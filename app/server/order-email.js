import { money } from "../catalog";
import { escapeEmailHtml, sendStoreEmail, storefrontOrigin } from "./store-email";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

function productImage({ imageSrc, image }) {
  const source = imageSrc || (image && `/images/enhanced/${encodeURIComponent(image)}.webp`);
  if (!source) return null;
  try {
    const url = new URL(source, storefrontOrigin);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function productRow(item) {
  const name = escapeEmailHtml(item.name);
  const imageUrl = productImage(item);
  return `<tr>
    <td style="width:72px;padding:14px 12px 14px 0;border-bottom:1px solid #e4ebe7;vertical-align:top">
      ${imageUrl ? `<img src="${escapeEmailHtml(imageUrl)}" alt="${name}" width="64" style="width:64px;height:auto;max-height:80px;display:block;border-radius:8px;background:#edf3ef">` : ""}
    </td>
    <td style="padding:14px 10px 14px 0;border-bottom:1px solid #e4ebe7;vertical-align:top">
      <strong style="color:#183429">${name}</strong><br>
      <span style="font-size:13px;color:#4e6058">${escapeEmailHtml(item.variant)} · ${item.quantity} × ${money(item.price)}</span>
    </td>
    <td align="right" style="padding:14px 0;border-bottom:1px solid #e4ebe7;vertical-align:top;white-space:nowrap"><strong>${money(item.total)}</strong></td>
  </tr>`;
}

export function sendOrderEmail({ receipt, delivery, hasAccount }) {
  const { id, createdAt, summary, paymentMethod, paymentStatus } = receipt;
  const demo = paymentMethod === "online-demo";
  const reference = id.slice(0, 8).toUpperCase();
  const date = dateFormat.format(new Date(createdAt));
  const title = demo ? "Demo order summary" : "Order invoice";
  const heading = demo ? "Your demo order is confirmed" : "Thank you for your order";
  const introduction = demo
    ? "Your demo order was recorded. No payment was taken and this order will not ship."
    : "We’ve received your order. Your invoice and delivery details are below.";
  const method = demo ? "Online Payment Demo" : "Cash on Delivery";
  const shipping = summary.shipping ? money(summary.shipping) : "Free";
  const address = [delivery.address, `${delivery.city} ${delivery.postalCode}`, delivery.country];
  const estimate = process.env.ORDER_DELIVERY_ESTIMATE?.trim() || "3–5 business days after dispatch";
  const deliveryLabel = demo ? "Standard delivery estimate for real orders" : "Estimated delivery";
  const totals = [
    ["Subtotal", money(summary.subtotal)],
    ["Standard shipping", shipping],
    [demo ? "Demo total" : "Total due on delivery", money(summary.total)],
  ];
  const orderUrl = hasAccount ? `${storefrontOrigin}/account/orders/${id}` : null;
  const subject = `${title} #${reference} | Furniture.`;

  return sendStoreEmail("Order", {
    email: delivery.email,
    subject,
    text: [
      heading, `Hi ${delivery.name},`, introduction, "",
      `${title} #${reference} · ${date}`, `Order reference: ${id}`, "",
      ...summary.items.map((item) => `${item.name} · ${item.variant} · ${item.quantity} × ${money(item.price)} = ${money(item.total)}`),
      "", ...totals.map(([label, value]) => `${label}: ${value}`), `Payment: ${method} · ${paymentStatus}`, "",
      "Deliver to", delivery.name, ...address, `${deliveryLabel}: ${estimate}`,
      "", orderUrl ? `View order status: ${orderUrl}` : `Storefront: ${storefrontOrigin}`,
      "The Furniture. team",
    ].join("\n"),
    html: `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:#f2f5f3;color:#233a30;font-family:Arial,sans-serif;line-height:1.5">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f5f3">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #dce6de;border-radius:12px">
        <tr><td style="padding:26px 24px;background:#004825;color:#ffffff;border-radius:12px 12px 0 0">
          <div style="font-size:18px;font-weight:bold">Furniture.</div>
          <h1 style="font-size:25px;line-height:1.25;margin:8px 0 0">${heading}</h1>
        </td></tr>
        <tr><td style="padding:22px 24px 28px">
          <p style="margin:0 0 8px">Hi ${escapeEmailHtml(delivery.name)},</p>
          <p style="margin:0 0 18px">${introduction}</p>
          <h2 style="margin:0;font-size:20px">${title} #${reference}</h2>
          <p style="margin:2px 0 14px;color:#4e6058;font-size:13px">${date}<br>Order reference ${id}</p>
          <table width="100%" cellspacing="0" cellpadding="0" aria-label="Order items">
            <tr>
              <th colspan="2" align="left" style="padding:7px 0;border-bottom:1px solid #cbdad0;color:#345147;font-size:13px">Product</th>
              <th align="right" style="padding:7px 0;border-bottom:1px solid #cbdad0;color:#345147;font-size:13px">Amount</th>
            </tr>
            ${summary.items.map(productRow).join("")}
          </table>
          <table width="100%" cellspacing="0" cellpadding="0" aria-label="Order totals" style="margin:16px 0">
            ${totals.map(([label, value], index) => `<tr>
              <th scope="row" align="left" style="padding:5px 0;font-weight:${index === 2 ? "bold" : "normal"}">${label}</th>
              <td align="right" style="padding:5px 0;font-weight:${index === 2 ? "bold" : "normal"}">${value}</td>
            </tr>`).join("")}
          </table>
          <p style="margin:0 0 16px"><strong>Payment</strong><br>${method} · ${escapeEmailHtml(paymentStatus)}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf5ef;border-radius:8px">
            <tr><td style="padding:14px 16px">
              <strong>Deliver to</strong><br>${escapeEmailHtml(delivery.name)}<br>${address.map(escapeEmailHtml).join("<br>")}
              <p style="margin:10px 0 0"><strong>${deliveryLabel}</strong><br>${escapeEmailHtml(estimate)}</p>
            </td></tr>
          </table>
          <p style="margin:20px 0 0"><a href="${orderUrl || storefrontOrigin}" style="color:#004825;font-weight:bold">${orderUrl ? "View order status" : "Visit Furniture."}</a></p>
          <p style="margin:16px 0 0;color:#4e6058">The Furniture. team</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`,
  });
}
