import { createHash, timingSafeEqual } from "node:crypto";
import { default as nextWorker } from "../.open-next/worker.js";
import { migrationTables } from "../app/server/store-schema";
export { ShopStore } from "./durable-store";

const importPath = "/.deployment/import-store";
const maxSnapshotBytes = 20 * 1024 * 1024;
const digest = (value) => createHash("sha256").update(value).digest();

async function importStore(request, env) {
  const token = env.FURNITURE_MIGRATION_TOKEN;
  const authorization = request.headers.get("Authorization") || "";
  if (request.method !== "POST" || typeof token !== "string" || token.length < 32 ||
      !timingSafeEqual(digest(authorization), digest("Bearer " + token))) return new Response(null, { status: 404 });

  if (Number(request.headers.get("Content-Length")) > maxSnapshotBytes) {
    return Response.json({ error: "The migration exceeds the 20 MiB limit." }, { status: 413 });
  }

  let text, snapshot;
  try {
    text = await request.text();
    if (Buffer.byteLength(text) > maxSnapshotBytes) return Response.json({ error: "The migration exceeds the 20 MiB limit." }, { status: 413 });
    snapshot = JSON.parse(text);
  } catch {
    return Response.json({ error: "Invalid store snapshot." }, { status: 400 });
  }

  const correctTables = snapshot?.version === 1 && Object.entries(migrationTables).every(([table, columns]) =>
    Array.isArray(snapshot.tables?.[table]) && snapshot.tables[table].every((row) =>
      Array.isArray(row) && row.length === columns.length && row.every((value, index) => {
        if (value === null || typeof value === "string" || typeof value === "number") return true;
        return (columns[index] === "avatar" || (table === "photos" && columns[index] === "data")) &&
          typeof value?.base64 === "string" && /^[A-Za-z0-9+/]+=*$/.test(value.base64);
      })
    )
  );
  if (!correctTables || !snapshot.tables.settings.every(([key]) => ["seeded", "admin-password", "catalog-edited"].includes(key)) ||
      !snapshot.tables.settings.some(([key, value]) => key === "seeded" && value === "1")) {
    return Response.json({ error: "Snapshot does not match the store schema." }, { status: 400 });
  }
  try {
    const result = await env.SHOP_STORE.getByName("furniture").run("importSnapshot", [snapshot, digest(text).toString("hex")]);
    return Response.json(result, { status: result.conflict ? 409 : 200 });
  } catch {
    return Response.json({ error: "The snapshot could not be imported. No partial records were applied." }, { status: 400 });
  }
}

export default {
  fetch(request, env, context) {
    if (new URL(request.url).pathname === importPath) return importStore(request, env);
    return nextWorker.fetch(request, env, context);
  },
};
