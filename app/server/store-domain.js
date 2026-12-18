import { createHash, randomUUID } from "node:crypto";
import { products } from "../catalog";
import { getProduct } from "../product-details";
import { catalogLines, normalizeCart } from "../cart";
import { orderPricing } from "../checkout/order";
import { orderEmailStatuses } from "../order-status";
import { migrationTables } from "./store-schema";
import { newsletterCampaignOperations } from "./newsletter-campaign-store";

export function seedStore(db, transact, importLegacy = () => {}) {
  transact(() => {
    if (db.prepare("SELECT 1 FROM settings WHERE key = 'seeded'").get()) return;
    const insert = db.prepare("INSERT OR IGNORE INTO products (id, position, data) VALUES (?, ?, ?)");
    products.forEach(({ id }, index) => insert.run(id, index, JSON.stringify(getProduct(id))));
    importLegacy(db);
    db.prepare("INSERT INTO settings (key, value) VALUES ('seeded', '1')").run();
  });
}

export function storeOperations(db, transact) {
  function readCatalog() {
    return db.prepare("SELECT data FROM products ORDER BY position, id").all().map(({ data }) => JSON.parse(data));
  }

  function updateInventory(lines, items, direction) {
    const changed = new Map();
    for (const { key, quantity } of items) {
      const line = lines.get(key);
      if (!line) continue;
      line.variant.stock += direction * quantity;
      changed.set(line.product.id, line.product);
    }
    const update = db.prepare("UPDATE products SET data = ?, revision = revision + 1 WHERE id = ?");
    for (const [id, product] of changed) update.run(JSON.stringify(product), id);
  }

  return {
    ...newsletterCampaignOperations(db, transact),
    addContactMessage({ id, name, email, topic, orderReference, message }) {
      return transact(() => {
        const now = new Date();
        const since = new Date(now.getTime() - 10 * 60_000).toISOString();
        const { count } = db.prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE email = ? AND created_at >= ?").get(email, since);
        if (count >= 3) return false;
        db.prepare("INSERT INTO contact_messages VALUES (?, ?, ?, ?, ?, ?, ?)")
          .run(id, name, email, topic, orderReference, message, now.toISOString());
        db.prepare("INSERT INTO contact_email_notifications (message_id) VALUES (?)").run(id);
        return true;
      });
    },
    finishContactNotification(id, delivered) {
      db.prepare("UPDATE contact_email_notifications SET state = ? WHERE message_id = ? AND state = 'pending'")
        .run(delivered ? "sent" : "failed", id);
    },
    listContactMessages() {
      const messages = db.prepare(`
        SELECT messages.*, notifications.state AS notification_state
        FROM contact_messages AS messages LEFT JOIN contact_email_notifications AS notifications ON notifications.message_id = messages.id
        ORDER BY messages.created_at DESC, messages.id DESC
      `).all();
      const replies = db.prepare("SELECT * FROM contact_replies ORDER BY created_at, id").all();
      const inbox = new Map(messages.map((message) => [message.id, { ...message, replies: [] }]));
      for (const reply of replies) inbox.get(reply.message_id)?.replies.push(reply);
      return [...inbox.values()];
    },
    claimContactReply({ id, messageId, subject, body }) {
      return transact(() => {
        const message = db.prepare("SELECT id, name, email, topic FROM contact_messages WHERE id = ?").get(messageId);
        if (!message) return { status: "missing" };
        const previous = db.prepare("SELECT * FROM contact_replies WHERE id = ?").get(id);
        if (previous) {
          if (previous.message_id !== messageId || previous.subject !== subject || previous.body !== body) return { status: "conflict" };
          if (previous.state === "sending" && Date.parse(previous.created_at) < Date.now() - 120_000) return { status: "unconfirmed" };
          return { status: previous.state };
        }
        const busy = db.prepare("SELECT 1 FROM contact_replies WHERE message_id = ? AND state = 'sending' AND created_at >= ?")
          .get(messageId, new Date(Date.now() - 120_000).toISOString());
        if (busy) return { status: "busy" };
        db.prepare("INSERT INTO contact_replies VALUES (?, ?, ?, ?, 'sending', ?)")
          .run(id, messageId, subject, body, new Date().toISOString());
        return { status: "claimed", recipient: message };
      });
    },
    finishContactReply(id, delivered) {
      db.prepare("UPDATE contact_replies SET state = ? WHERE id = ? AND state = 'sending'")
        .run(delivered ? "sent" : "failed", id);
      return db.prepare("SELECT state FROM contact_replies WHERE id = ?").get(id)?.state;
    },
    addNewsletterSubscriber(email, subscribedAt, unsubscribeHash) {
      return db.prepare("INSERT INTO newsletter_subscribers VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING")
        .run(email, subscribedAt, unsubscribeHash).changes === 1;
    },
    listNewsletterSubscribers() {
      return db.prepare("SELECT email, subscribed_at FROM newsletter_subscribers ORDER BY subscribed_at DESC, email").all();
    },
    removeNewsletterSubscriber(unsubscribeHash) {
      db.prepare(`
        DELETE FROM newsletter_subscribers WHERE unsubscribe_hash = ? OR unsubscribe_hash = (
          SELECT subscription_hash FROM newsletter_unsubscribe_links WHERE token_hash = ?
        )
      `).run(unsubscribeHash, unsubscribeHash);
      return true;
    },
    readCatalog,
    readProduct(id) {
      const row = db.prepare("SELECT data, revision FROM products WHERE id = ?").get(id);
      return row ? { product: JSON.parse(row.data), revision: row.revision } : null;
    },
    writeProduct(product, revision, photo) {
      return transact(() => {
        if (revision != null && db.prepare("SELECT revision FROM products WHERE id = ?").get(product.id)?.revision !== revision) return false;
        if (photo) {
          const id = randomUUID();
          db.prepare("INSERT INTO photos VALUES (?, ?, ?)").run(id, photo.type, photo.data);
          const imageSrc = "/api/product-images/" + id;
          product.imageSrc = imageSrc;
          product.variants = product.variants.map((variant) => variant.imageSrc ? variant : { ...variant, imageSrc });
        }
        for (const variant of product.variants) variant.imageSrc ||= product.imageSrc;
        if (revision == null) {
          const { position } = db.prepare("SELECT COALESCE(MIN(position), 0) - 1 AS position FROM products").get();
          db.prepare("INSERT INTO products (id, position, data) VALUES (?, ?, ?)").run(product.id, position, JSON.stringify(product));
        } else {
          db.prepare("UPDATE products SET data = ?, revision = revision + 1 WHERE id = ?").run(JSON.stringify(product), product.id);
        }
        db.prepare("INSERT OR IGNORE INTO settings VALUES ('catalog-edited', '1')").run();
        return true;
      });
    },
    deleteProduct(id, revision) {
      return transact(() => {
        const deleted = db.prepare("DELETE FROM products WHERE id = ? AND revision = ?").run(id, revision).changes === 1;
        if (deleted) db.prepare("INSERT OR IGNORE INTO settings VALUES ('catalog-edited', '1')").run();
        return deleted;
      });
    },
    readProductImage(id) {
      const row = db.prepare("SELECT type, data FROM photos WHERE id = ?").get(id);
      return row ? { type: row.type, data: row.data } : null;
    },
    listOrders() {
      return db.prepare("SELECT id, data, status, updated FROM orders ORDER BY updated DESC").all().map(({ data, ...row }) => ({
        ...row, ...JSON.parse(data),
      }));
    },
    listCustomerOrders(customerId) {
      return db.prepare(`
        SELECT orders.id, orders.data, orders.status, orders.updated
        FROM customer_orders JOIN orders ON orders.id = customer_orders.order_id
        WHERE customer_orders.customer_id = ?
        ORDER BY json_extract(orders.data, '$.receipt.createdAt') DESC
      `).all(customerId).map(({ data, ...row }) => ({ ...row, receipt: JSON.parse(data).receipt }));
    },
    readCustomerOrder(customerId, id) {
      const row = db.prepare(`
        SELECT orders.id, orders.data, orders.status, orders.updated
        FROM customer_orders JOIN orders ON orders.id = customer_orders.order_id
        WHERE customer_orders.customer_id = ? AND customer_orders.order_id = ?
      `).get(customerId, id);
      if (!row) return null;
      const { receipt, delivery } = JSON.parse(row.data);
      return { id: row.id, status: row.status, updated: row.updated, receipt, delivery };
    },
    changeOrderStatus(id, status) {
      return transact(() => {
        const row = db.prepare(`
          SELECT data, status, reserved,
            EXISTS(SELECT 1 FROM customer_orders WHERE order_id = orders.id) AS has_account
          FROM orders WHERE id = ?
        `).get(id);
        if (!row || row.status === "cancelled") return false;
        if (row.status === status) return { notification: null };
        if (status === "cancelled" && row.reserved) updateInventory(catalogLines(readCatalog()), JSON.parse(row.data).receipt.summary.items, 1);
        db.prepare("UPDATE orders SET status = ?, updated = ?, reserved = ? WHERE id = ?")
          .run(status, new Date().toISOString(), status === "cancelled" ? 0 : row.reserved, id);
        if (!orderEmailStatuses.includes(status)) return { notification: null };

        const { receipt, delivery } = JSON.parse(row.data);
        return {
          notification: {
            id, status, name: delivery?.name, email: delivery?.email,
            hasAccount: Boolean(row.has_account), demo: receipt?.paymentMethod === "online-demo",
          },
        };
      });
    },
    placeOrder({ orderId, items, delivery, paymentMethod, expectedTotal, customerId }) {
      const sortedItems = JSON.stringify(Object.fromEntries(Object.entries(items).sort()));
      const fingerprint = createHash("sha256").update(JSON.stringify({ cart: JSON.parse(sortedItems), delivery, paymentMethod })).digest("hex");
      return transact(() => {
        const previous = db.prepare(`
          SELECT orders.data, customer_orders.customer_id FROM orders
          LEFT JOIN customer_orders ON customer_orders.order_id = orders.id WHERE orders.id = ?
        `).get(orderId);
        if (previous) {
          const { receipt, delivery: savedDelivery, fingerprint: savedFingerprint } = JSON.parse(previous.data);
          const savedItems = Object.fromEntries(receipt.summary.items.map(({ key, quantity }) => [key, quantity]).sort());
          if (previous.customer_id === customerId && (savedFingerprint === fingerprint ||
              (receipt.paymentMethod === paymentMethod && JSON.stringify(savedDelivery) === JSON.stringify(delivery) &&
               JSON.stringify(savedItems) === sortedItems))) return { status: 200, payload: receipt };
          return { status: 409, payload: { error: "This order was already submitted with different details." } };
        }
        const lines = catalogLines(readCatalog());
        const cart = normalizeCart(items, lines);
        if (!Object.keys(cart).length || Object.keys(items).length !== Object.keys(cart).length ||
            Object.entries(cart).some(([key, quantity]) => items[key] !== quantity)) {
          return { status: 409, payload: { error: "Stock changed for an item. Review your cart and try again." } };
        }
        const summary = orderPricing(cart, lines);
        if (expectedTotal != null && expectedTotal !== summary.total) {
          return { status: 409, payload: { error: "Your order total changed. Return to checkout and review the new total." } };
        }
        const reserve = paymentMethod === "cash";
        const receipt = {
          id: orderId, createdAt: new Date().toISOString(), summary, paymentMethod,
          paymentStatus: reserve ? "Due on delivery" : "Simulated · no charge",
        };
        if (reserve) updateInventory(lines, summary.items, -1);
        db.prepare("INSERT INTO orders (id, data, status, updated, reserved) VALUES (?, ?, 'pending', ?, ?)")
          .run(orderId, JSON.stringify({ receipt, delivery, fingerprint }), receipt.createdAt, reserve ? 1 : 0);
        if (customerId) db.prepare("INSERT INTO customer_orders (order_id, customer_id) VALUES (?, ?)").run(orderId, customerId);
        return { status: 201, payload: receipt };
      });
    },
    importSnapshot(snapshot, fingerprint) {
      return transact(() => {
        const imported = db.prepare("SELECT value FROM settings WHERE key = 'cloudflare-import'").get();
        if (imported?.value === fingerprint) return { alreadyImported: true };
        const { customers, orders } = db.prepare(
          "SELECT (SELECT COUNT(*) FROM customers) AS customers, (SELECT COUNT(*) FROM orders) AS orders",
        ).get();
        if (imported || ((customers || orders) && snapshot.keepLiveData !== true) ||
            db.prepare("SELECT 1 FROM settings WHERE key IN ('catalog-edited', 'admin-password')").get()) {
          return { conflict: true };
        }

        const importedCustomerIds = new Set(snapshot.tables.customers.map(([id]) => id));
        const importedEmails = new Set(snapshot.tables.customers.map(([, , email]) => email.toLowerCase()));
        const liveCustomers = customers ? db.prepare("SELECT id, email FROM customers").all() : [];
        if (liveCustomers.some(({ id, email }) => importedCustomerIds.has(id) || importedEmails.has(email.toLowerCase()))) {
          return { conflict: true };
        }

        const liveOrders = orders ? db.prepare("SELECT id, data, reserved FROM orders").all() : [];
        const importedOrderIds = new Set(snapshot.tables.orders.map(([id]) => id));
        if (liveOrders.some(({ id }) => importedOrderIds.has(id))) return { conflict: true };

        // The incoming stock already accounts for local orders. Also reserve any units allocated by live orders.
        const reservations = new Map();
        for (const { data } of liveOrders.filter(({ reserved }) => reserved)) {
          for (const { key, quantity } of JSON.parse(data).receipt.summary.items) {
            reservations.set(key, (reservations.get(key) ?? 0) + quantity);
          }
        }
        const reservedItems = Array.from(reservations, ([key, quantity]) => ({ key, quantity }));
        const incomingLines = catalogLines(snapshot.tables.products.map(([, , data]) => JSON.parse(data)));
        if (reservedItems.some(({ key, quantity }) => (incomingLines.get(key)?.variant.stock ?? -1) < quantity)) {
          return { conflict: true };
        }

        db.prepare("DELETE FROM products").run();
        db.prepare("DELETE FROM settings WHERE key = 'seeded'").run();
        for (const [table, columns] of Object.entries(migrationTables)) {
          const insert = db.prepare(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`);
          for (const row of snapshot.tables[table]) insert.run(...row.map((value) => value?.base64 ? Buffer.from(value.base64, "base64") : value));
        }
        if (reservedItems.length) updateInventory(incomingLines, reservedItems, -1);
        db.prepare("INSERT INTO settings VALUES ('cloudflare-import', ?)").run(fingerprint);
        return { imported: true, keptLiveOrders: liveOrders.length, keptLiveCustomers: liveCustomers.length };
      });
    },
  };
}
