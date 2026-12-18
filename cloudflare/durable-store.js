import { DurableObject } from "cloudflare:workers";
import { storeSchema } from "../app/server/store-schema";
import { seedStore, storeOperations } from "../app/server/store-domain";
import { identityOperations } from "../app/server/identity-domain";

function sqliteAdapter(storage) {
  const { sql } = storage;
  function bind(value) {
    return ArrayBuffer.isView(value) ? value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) : value ?? null;
  }
  return {
    prepare(query) {
      return {
        get: (...args) => sql.exec(query, ...args.map(bind)).toArray()[0],
        all: (...args) => sql.exec(query, ...args.map(bind)).toArray(),
        run(...args) {
          sql.exec(query, ...args.map(bind)).toArray();
          return { changes: sql.exec("SELECT changes() AS count").one().count };
        },
      };
    },
  };
}

export class ShopStore extends DurableObject {
  #operations;

  constructor(ctx, env) {
    super(ctx, env);
    const { storage } = ctx;
    for (const statement of storeSchema.split(";").filter((part) => part.trim())) storage.sql.exec(statement);
    const db = sqliteAdapter(storage);
    const transact = (work) => storage.transactionSync(work);
    seedStore(db, transact);
    this.#operations = { ...storeOperations(db, transact), ...identityOperations(db, transact, env.FURNITURE_ADMIN_PASSWORD) };
  }

  run(operation, args) {
    if (!Object.hasOwn(this.#operations, operation)) throw new Error("Unknown store operation.");
    return this.#operations[operation](...args);
  }
}
