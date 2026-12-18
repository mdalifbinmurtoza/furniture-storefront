import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { orderIdPattern, storeSchema } from "./store-schema";
import { seedStore, storeOperations } from "./store-domain";
import { identityOperations } from "./identity-domain";

function importOrders(db) {
  const folder = process.env.FURNITURE_LEGACY_ORDERS_PATH || join(process.cwd(), ".orders");
  let files;
  try {
    files = readdirSync(/* turbopackIgnore: true */ folder);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return;
  }
  const insert = db.prepare("INSERT OR IGNORE INTO orders (id, data, status, updated) VALUES (?, ?, 'pending', ?)");
  for (const name of files) {
    const id = name.slice(0, -5);
    if (!name.endsWith(".json") || !orderIdPattern.test(id)) continue;
    try {
      const filename = join(/* turbopackIgnore: true */ folder, name);
      const payload = JSON.parse(readFileSync(/* turbopackIgnore: true */ filename, "utf8"));
      if (payload.receipt?.id === id && payload.delivery && payload.receipt.summary?.items) {
        insert.run(id, JSON.stringify(payload), payload.receipt.createdAt);
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
}

function localOperations() {
  if (globalThis.furnitureLocalOperations) return globalThis.furnitureLocalOperations;
  const file = process.env.FURNITURE_STORE_PATH || join(process.cwd(), ".store", "furniture.sqlite");
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(storeSchema);
  function transact(work) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  seedStore(db, transact, importOrders);
  globalThis.furnitureLocalOperations = { ...storeOperations(db, transact), ...identityOperations(db, transact) };
  return globalThis.furnitureLocalOperations;
}

export function callLocalStore(operation, args) {
  return localOperations()[operation](...args);
}
