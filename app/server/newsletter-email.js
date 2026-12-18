import { escapeEmailHtml, sendStoreEmail, storefrontOrigin } from "./store-email";

export function sendNewsletterWelcome(email, token) {
  const unsubscribeUrl = `${storefrontOrigin}/newsletter/unsubscribe?token=${token}`;
  const collectionsUrl = `${storefrontOrigin}/#products`;
  return sendStoreEmail("Newsletter", {
    email,
    subject: "Welcome to the Furniture. newsletter",
    text: `Thanks for subscribing to our newsletter!\n\nYou’ll hear about upcoming offers, new products and collections, and restocks.\n\nExplore our collections: ${collectionsUrl}\n\nThe Furniture. team\n\nUnsubscribe: ${unsubscribeUrl}`,
    html: `<!doctype html>
<html lang="en"><body style="margin:0;background:#f2f5f3;color:#233a30;font-family:Arial,sans-serif;line-height:1.5">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce6de;border-radius:12px">
        <tr><td style="padding:24px;background:#004825;color:#fff;border-radius:12px 12px 0 0">
          <strong>Furniture.</strong>
          <h1 style="margin:6px 0 0;font-size:24px">Welcome to our newsletter</h1>
        </td></tr>
        <tr><td style="padding:22px 24px">
          <p style="margin:0 0 12px">Thanks for subscribing. Here’s what you’ll hear about from us:</p>
          <ul style="padding-left:22px">
            <li>Upcoming offers and seasonal promotions</li>
            <li>New furniture, finishes, and collections</li>
            <li>Restocks and product updates</li>
          </ul>
          <p style="margin:16px 0"><a href="${collectionsUrl}" style="color:#004825;font-weight:bold">Explore our collections</a></p>
          <p style="margin:0;color:#4e6058">The Furniture. team</p>
          <p style="margin:22px 0 0;font-size:13px"><a href="${unsubscribeUrl}" style="color:#4e6058">Unsubscribe</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`,
  });
}

export function sendNewsletterCampaign({ email, subject, message, token }) {
  const unsubscribeUrl = `${storefrontOrigin}/newsletter/unsubscribe?token=${token}`;
  return sendStoreEmail("Newsletter campaign", {
    email,
    subject,
    text: `${message}\n\nShop Furniture.: ${storefrontOrigin}/#products\n\nUnsubscribe: ${unsubscribeUrl}`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f2f5f3;color:#233a30;font-family:Arial,sans-serif;line-height:1.6">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #dce6de;border-radius:12px">
        <tr><td style="padding:24px;background:#004825;color:#fff;border-radius:12px 12px 0 0">
          <strong>Furniture.</strong>
          <h1 style="margin:6px 0 0;font-size:24px">${escapeEmailHtml(subject)}</h1>
        </td></tr>
        <tr><td style="padding:22px 24px">
          <p style="margin:0 0 16px;overflow-wrap:anywhere">${escapeEmailHtml(message).replace(/\r?\n/g, "<br>")}</p>
          <p><a href="${storefrontOrigin}/#products" style="color:#004825;font-weight:bold">Shop Furniture.</a></p>
          <p style="margin:22px 0 0;font-size:13px"><a href="${unsubscribeUrl}" style="color:#4e6058">Unsubscribe</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`,
  });
}
