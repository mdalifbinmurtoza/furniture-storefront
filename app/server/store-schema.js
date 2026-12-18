export const storeSchema = `
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL);
  CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, data TEXT NOT NULL, status TEXT NOT NULL, updated TEXT NOT NULL, reserved INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS customers (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS customer_profiles (
    customer_id TEXT PRIMARY KEY REFERENCES customers(id), phone TEXT NOT NULL DEFAULT '',
    address TEXT, avatar BLOB, avatar_version TEXT
  );
  CREATE TABLE IF NOT EXISTS customer_sessions (token TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES customers(id), expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS customer_orders (order_id TEXT PRIMARY KEY REFERENCES orders(id), customer_id TEXT NOT NULL REFERENCES customers(id));
  CREATE INDEX IF NOT EXISTS customer_orders_owner ON customer_orders(customer_id);
  CREATE TABLE IF NOT EXISTS newsletter_subscribers (email TEXT PRIMARY KEY COLLATE NOCASE, subscribed_at TEXT NOT NULL, unsubscribe_hash TEXT NOT NULL UNIQUE);
`;

export const orderIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

// Parent tables come first. Session tokens are intentionally outside the migration.
export const migrationTables = {
  settings: ["key", "value"],
  products: ["id", "position", "data", "revision"],
  photos: ["id", "type", "data"],
  customers: ["id", "name", "email", "salt", "password_hash"],
  customer_profiles: ["customer_id", "phone", "address", "avatar", "avatar_version"],
  orders: ["id", "data", "status", "updated", "reserved"],
  customer_orders: ["order_id", "customer_id"],
};
