import { connect } from "node:tls";
import nodemailer from "nodemailer";

const smtpHost = "smtp.gmail.com";
const smtpPort = 465;
const accountUrl = "https://furniture-storefront.mdalifbinmurtoza.workers.dev/account";
const escapeCharacters = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function connectWorkerSmtp({ connectionTimeout }, callback) {
  // Keep the hostname for Workers egress instead of passing a pre-resolved IP.
  const socket = connect({ host: smtpHost, port: smtpPort, servername: smtpHost, rejectUnauthorized: true }, () => {
    clearTimeout(timer);
    socket.removeListener("error", onError);
    callback(null, { connection: socket, secured: true });
  });
  const timer = setTimeout(() => socket.destroy(Object.assign(new Error("SMTP connection timed out"), {
    code: "ETIMEDOUT",
  })), connectionTimeout);
  function onError(error) {
    clearTimeout(timer);
    callback(error);
  }
  socket.once("error", onError);
}

export async function sendWelcomeEmail({ name, email }) {
  const user = process.env.GMAIL_SMTP_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return;

  const safeName = name.replace(/[&<>"']/g, (character) => escapeCharacters[character]);
  try {
    const smtp = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: true,
      ...(process.env.FURNITURE_WORKERS_BUILD === "1" ? { getSocket: connectWorkerSmtp } : {}),
      auth: { user, pass },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });

    await smtp.sendMail({
      from: { name: "Furniture.", address: user },
      to: { address: email },
      subject: "Welcome to Furniture.",
      text: `Hi ${name},\n\nThanks for creating your Furniture. account. You can track your orders and manage your delivery details in My Account.\n\nMy Account: ${accountUrl}\n\nThe Furniture. team`,
      html: `<h1>Welcome to Furniture.</h1>
<p>Hi ${safeName},</p>
<p>Thanks for creating your Furniture. account. You can track your orders and manage your delivery details in My Account.</p>
<p><a href="${accountUrl}">Open My Account</a></p>
<p>The Furniture. team</p>`,
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    console.error("Welcome email delivery failed.", error?.code, error?.responseCode, error?.originalCode);
  }
}
