import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { hashPassword, matchesPassword } from "./password";

const timingCredential = { salt: "61bfd73635ff718fbf2aa80e874816b38c8f493da36c4142", hash: "0".repeat(128) };
const profileColumns = `
  SELECT customers.id, customers.name, customers.email,
    COALESCE(customer_profiles.phone, '') AS phone, customer_profiles.address,
    customer_profiles.avatar_version AS avatarVersion
  FROM customers LEFT JOIN customer_profiles ON customer_profiles.customer_id = customers.id
`;

function hydrateProfile(row) {
  return row ? { ...row, address: row.address ? JSON.parse(row.address) : null } : null;
}

export function identityOperations(db, transact, bootstrapPassword) {
  const credential = () => db.prepare("SELECT value FROM settings WHERE key = 'admin-password'").get();
  const createAdmin = (password) => db.prepare("INSERT OR IGNORE INTO settings VALUES ('admin-password', ?)")
    .run(JSON.stringify(hashPassword(password))).changes === 1;
  const bootstrap = typeof bootstrapPassword === "string" && bootstrapPassword.length >= 12 && bootstrapPassword.length <= 128 ? bootstrapPassword : null;
  return {
    hasAdmin() {
      return Boolean(credential() || bootstrap);
    },
    createAdmin,
    checkAdminPassword(password) {
      const value = credential()?.value;
      if (value) {
        const { salt, hash } = JSON.parse(value);
        return matchesPassword(password, salt, hash);
      }
      if (!bootstrap) return false;
      const digest = (value) => createHash("sha256").update(value).digest();
      return timingSafeEqual(digest(password), digest(bootstrap)) && createAdmin(password);
    },
    adminSession(token, now) {
      return Boolean(db.prepare("SELECT 1 FROM sessions WHERE token = ? AND expires > ?").get(token, now));
    },
    startAdminSession(token, expires, now) {
      return transact(() => {
        db.prepare("DELETE FROM sessions WHERE expires <= ?").run(now);
        db.prepare("INSERT INTO sessions VALUES (?, ?)").run(token, expires);
      });
    },
    endAdminSession(token) {
      db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    },
    currentCustomer(token, now) {
      const row = db.prepare(`
        SELECT customers.id, customers.name, customers.email FROM customer_sessions
        JOIN customers ON customers.id = customer_sessions.customer_id WHERE customer_sessions.token = ? AND customer_sessions.expires > ?
      `).get(token, now);
      return row ? { ...row } : null;
    },
    registerCustomer(name, email, password, phone) {
      const id = randomUUID();
      const { salt, hash } = hashPassword(password);
      return transact(() => {
        const result = db.prepare("INSERT OR IGNORE INTO customers (id, name, email, salt, password_hash) VALUES (?, ?, ?, ?, ?)")
          .run(id, name, email, salt, hash);
        if (!result.changes) return null;
        if (phone) db.prepare("INSERT INTO customer_profiles (customer_id, phone) VALUES (?, ?)").run(id, phone);
        return id;
      });
    },
    authenticateCustomer(email, password) {
      const customer = db.prepare("SELECT id, salt, password_hash FROM customers WHERE email = ?").get(email);
      const valid = matchesPassword(password, customer?.salt || timingCredential.salt, customer?.password_hash || timingCredential.hash);
      return valid && customer ? customer.id : null;
    },
    startCustomerSession(id, token, previous, expires, now) {
      return transact(() => {
        if (previous) db.prepare("DELETE FROM customer_sessions WHERE token = ?").run(previous);
        db.prepare("DELETE FROM customer_sessions WHERE expires <= ?").run(now);
        db.prepare("INSERT INTO customer_sessions VALUES (?, ?, ?)").run(token, id, expires);
      });
    },
    endCustomerSession(token) {
      db.prepare("DELETE FROM customer_sessions WHERE token = ?").run(token);
    },
    readCustomerProfile(id) {
      return hydrateProfile(db.prepare(profileColumns + " WHERE customers.id = ?").get(id));
    },
    listCustomers() {
      return db.prepare(profileColumns + " ORDER BY customers.rowid DESC").all().map(hydrateProfile);
    },
    readCustomerAvatar(id) {
      return db.prepare("SELECT avatar FROM customer_profiles WHERE customer_id = ?").get(id)?.avatar ?? null;
    },
    updateCustomerProfile(id, { name, email, phone, currentPassword, avatar }) {
      return transact(() => {
        const saved = db.prepare("SELECT email, salt, password_hash FROM customers WHERE id = ?").get(id);
        if (!saved) return { error: "Sign in again to update your profile." };
        const emailChanged = saved.email !== email;
        if (emailChanged && (!currentPassword || !matchesPassword(currentPassword, saved.salt, saved.password_hash))) {
          return { error: "Enter your current password to change your email." };
        }
        if (emailChanged && db.prepare("SELECT 1 FROM customers WHERE email = ? AND id <> ?").get(email, id)) {
          return { error: "This email is already in use." };
        }
        db.prepare("UPDATE customers SET name = ?, email = ? WHERE id = ?").run(name, email, id);
        db.prepare(`
          INSERT INTO customer_profiles (customer_id, phone) VALUES (?, ?)
          ON CONFLICT(customer_id) DO UPDATE SET phone = excluded.phone
        `).run(id, phone);
        if (avatar !== undefined) {
          db.prepare("UPDATE customer_profiles SET avatar = ?, avatar_version = ? WHERE customer_id = ?").run(avatar, avatar ? randomUUID() : null, id);
        }
        if (emailChanged) db.prepare("DELETE FROM customer_sessions WHERE customer_id = ?").run(id);
        return { emailChanged };
      });
    },
    updateCustomerAddress(id, address) {
      db.prepare(`
        INSERT INTO customer_profiles (customer_id, address) VALUES (?, ?)
        ON CONFLICT(customer_id) DO UPDATE SET address = excluded.address
      `).run(id, address ? JSON.stringify(address) : null);
    },
    replaceCustomerPassword(id, currentPassword, newPassword) {
      return transact(() => {
        const saved = db.prepare("SELECT salt, password_hash FROM customers WHERE id = ?").get(id);
        if (!saved || !matchesPassword(currentPassword, saved.salt, saved.password_hash)) return false;
        const { salt, hash } = hashPassword(newPassword);
        db.prepare("UPDATE customers SET salt = ?, password_hash = ? WHERE id = ?").run(salt, hash, id);
        db.prepare("DELETE FROM customer_sessions WHERE customer_id = ?").run(id);
        return true;
      });
    },
  };
}
