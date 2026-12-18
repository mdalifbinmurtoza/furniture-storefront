import { contactTopics } from "../contact/topics";
import { escapeEmailHtml, sendStoreEmail, storefrontOrigin } from "./store-email";

const formatText = (value) => escapeEmailHtml(value).replace(/\r?\n/g, "<br>");

export function sendContactNotification({ id, name, email, topic, orderReference, message }) {
  const recipient = process.env.GMAIL_SMTP_USER?.trim();
  if (!recipient) return false;
  const label = contactTopics[topic] || "General inquiry";
  const adminUrl = `${storefrontOrigin}/admin?view=messages#message-${id}`;

  return sendStoreEmail("Contact notification", {
    email: recipient,
    replyTo: email,
    subject: `New contact message — ${label} | Furniture.`,
    text: `A new contact message has arrived.\n\nName: ${name}\nEmail: ${email}\nTopic: ${label}\nOrder reference: ${orderReference || "Not provided"}\n\n${message}\n\nView in Store Admin: ${adminUrl}`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f1f5f2;color:#253b30;font-family:Arial,sans-serif;line-height:1.6">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
        <table role="presentation" width="100%" style="max-width:570px;background:white;border:1px solid #dce6df;border-radius:12px" cellspacing="0" cellpadding="0">
          <tr><td style="background:#004825;color:white;padding:24px;border-radius:12px 12px 0 0"><strong>Furniture.</strong><h1 style="margin:6px 0 0;font-size:23px">New contact message</h1></td></tr>
          <tr><td style="padding:24px"><p><strong>Name:</strong> ${escapeEmailHtml(name)}<br><strong>Email:</strong> ${escapeEmailHtml(email)}<br><strong>Topic:</strong> ${escapeEmailHtml(label)}<br><strong>Order reference:</strong> ${escapeEmailHtml(orderReference || "Not provided")}</p>
            <p style="padding:14px;background:#f1f5f2;border-radius:8px;overflow-wrap:anywhere">${formatText(message)}</p>
            <p style="margin:24px 0 8px"><a href="${adminUrl}" style="background:#004825;color:white;border-radius:999px;padding:12px 20px;text-decoration:none;font-weight:bold">View in Store Admin</a></p>
          </td></tr>
        </table>
      </td></tr></table>
    </body></html>`,
  });
}

export function sendContactReply({ name, email, subject, body }) {
  return sendStoreEmail("Contact reply", {
    email,
    subject,
    text: `Hi ${name},\n\n${body}\n\nThe Furniture. team`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f1f5f2;color:#253b30;font-family:Arial,sans-serif;line-height:1.6">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
        <table role="presentation" width="100%" style="max-width:570px;background:white;border:1px solid #dce6df;border-radius:12px" cellspacing="0" cellpadding="0">
          <tr><td style="background:#004825;color:white;padding:24px;border-radius:12px 12px 0 0"><strong>Furniture.</strong><h1 style="margin:6px 0 0;font-size:23px">${escapeEmailHtml(subject)}</h1></td></tr>
          <tr><td style="padding:24px"><p>Hi ${escapeEmailHtml(name)},</p><p style="overflow-wrap:anywhere">${formatText(body)}</p><p>The Furniture. team</p><p><a href="${storefrontOrigin}" style="color:#004825;font-weight:bold">Visit Furniture.</a></p></td></tr>
        </table>
      </td></tr></table>
    </body></html>`,
  });
}
