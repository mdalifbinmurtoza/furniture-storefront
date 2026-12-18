import { emailAddress } from "../contact";
import { orderStatuses } from "../order-status";
import { escapeEmailHtml, sendStoreEmail, storefrontOrigin } from "./store-email";

const statusMessages = {
  confirmed: "We’ve confirmed your order and will prepare it for shipment.",
  shipped: "Your order has shipped and is on its way.",
  delivered: "Your order has been marked as delivered. Thank you for shopping with Furniture.",
};

export function sendOrderStatusEmail({ id, status, name, email, hasAccount, demo }) {
  const recipient = emailAddress(email);
  const message = Object.hasOwn(statusMessages, status) ? statusMessages[status] : null;
  if (!recipient || !message) return;

  const greeting = typeof name === "string" && name.trim() ? name.trim() : "there";
  const label = orderStatuses[status];
  const reference = id.slice(0, 8).toUpperCase();
  const orderName = demo ? "Demo order" : "Order";
  const details = demo ? "This is a demo status update. No shipment or payment is involved." : message;
  const orderUrl = hasAccount ? `${storefrontOrigin}/account/orders/${encodeURIComponent(id)}` : null;
  const help = "If you have a question, reply to this email with your order number.";

  return sendStoreEmail("Order status", {
    email: recipient,
    subject: `${orderName} #${reference} · ${label} | Furniture.`,
    text: [
      `Hi ${greeting},`, "", details, "",
      `Order number: #${reference}`, `Order reference: ${id}`, `Updated status: ${label}`,
      "", orderUrl ? `View your order: ${orderUrl}` : help, "", "The Furniture. team",
    ].join("\n"),
    html: `<!doctype html>
<html lang="en"><body style="margin:0;background:#f2f5f3;color:#233a30;font-family:Arial,sans-serif;line-height:1.5">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce6de;border-radius:12px">
        <tr><td style="padding:24px;background:#004825;color:#fff;border-radius:12px 12px 0 0">
          <strong>Furniture.</strong>
          <h1 style="margin:6px 0 0;font-size:24px">${orderName} update</h1>
        </td></tr>
        <tr><td style="padding:22px 24px">
          <p style="margin:0 0 12px">Hi ${escapeEmailHtml(greeting)},</p>
          <p style="margin:0 0 16px">${details}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf5ef;border-radius:8px">
            <tr><td style="padding:14px 16px">
              Order number <strong>#${reference}</strong><br>
              Updated status <strong>${label}</strong>
            </td></tr>
          </table>
          <p style="margin:10px 0;color:#4e6058;font-size:13px">Order reference ${escapeEmailHtml(id)}</p>
          <p style="margin:16px 0">${orderUrl ? `<a href="${orderUrl}" style="color:#004825;font-weight:bold">View your order</a>` : help}</p>
          <p style="margin:0;color:#4e6058">The Furniture. team</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`,
  });
}
