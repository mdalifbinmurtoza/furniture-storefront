import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
import { migrationTables } from "../app/server/store-schema.js";

const input = process.argv[2];
const keepLiveData = process.argv.includes("--keep-live-data");
const token = process.env.FURNITURE_MIGRATION_TOKEN;
if (!input || !token || token.length < 32) {
  console.error("Use npm run cf:migrate -- https://your-worker.workers.dev with FURNITURE_MIGRATION_TOKEN in this shell.");
  process.exit(1);
}

const url = new URL(input);
const localPreview = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
if ((!localPreview && url.protocol !== "https:") || url.username || url.password) throw new Error("Use the HTTPS Worker URL.");
const file = resolve(process.env.FURNITURE_STORE_PATH || ".store/furniture.sqlite");
const db = new DatabaseSync(file, { readOnly: true });
let tables;
try {
  db.exec("BEGIN");
  tables = Object.fromEntries(Object.entries(migrationTables).map(([table, columns]) => {
    const where = table === "settings" ? " WHERE key IN ('seeded', 'admin-password', 'catalog-edited')" : "";
    const rows = db.prepare(`SELECT ${columns.join(", ")} FROM ${table}${where} ORDER BY rowid`).all();
    return [table, rows.map((row) => columns.map((name) =>
      ArrayBuffer.isView(row[name]) ? { base64: Buffer.from(row[name]).toString("base64") } : row[name]
    ))];
  }));
} finally {
  db.close();
}

const body = JSON.stringify({ version: 1, tables, ...(keepLiveData ? { keepLiveData: true } : {}) });
if (Buffer.byteLength(body) > 20 * 1024 * 1024) throw new Error("This shop exceeds the 20 MiB one-time import limit.");
const response = await fetch(new URL("/.deployment/import-store", url), {
  method: "POST",
  headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  redirect: "error",
  body,
});
if (!response.ok) {
  const message = response.status === 409
    ? "The destination already has store data. It was left intact."
    : `Migration failed (HTTP ${response.status}). Check the destination and token.`;
  throw new Error(message);
}
const result = await response.json();
console.log(result.alreadyImported ? "This snapshot was already imported." :
  `Imported ${tables.products.length} products, ${tables.customers.length} customers and ${tables.orders.length} orders.`);
if (result.keptLiveOrders || result.keptLiveCustomers) {
  console.log(`Preserved ${result.keptLiveCustomers} existing live customers and ${result.keptLiveOrders} orders.`);
}
