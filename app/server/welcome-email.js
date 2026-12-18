import { escapeEmailHtml, sendStoreEmail, storefrontOrigin } from "./store-email";

const accountUrl = `${storefrontOrigin}/account`;

export function sendWelcomeEmail({ name, email }) {
  return sendStoreEmail("Welcome", {
    email,
    subject: "Welcome to Furniture.",
    text: `Hi ${name},\n\nThanks for creating your Furniture. account. You can track your orders and manage your delivery details in My Account.\n\nMy Account: ${accountUrl}\n\nThe Furniture. team`,
    html: `<h1>Welcome to Furniture.</h1>
<p>Hi ${escapeEmailHtml(name)},</p>
<p>Thanks for creating your Furniture. account. You can track your orders and manage your delivery details in My Account.</p>
<p><a href="${accountUrl}">Open My Account</a></p>
<p>The Furniture. team</p>`,
  });
}
