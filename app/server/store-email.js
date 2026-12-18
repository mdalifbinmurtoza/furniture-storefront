import { connect } from "node:tls";
import nodemailer from "nodemailer";

const smtpHost = "smtp.gmail.com";
const smtpPort = 465;
export const storefrontOrigin = "https://furniture-storefront.mdalifbinmurtoza.workers.dev";
const escapeCharacters = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeEmailHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => escapeCharacters[character]);
}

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

export async function sendStoreEmail(kind, { email, subject, text, html, replyTo }) {
  const user = process.env.GMAIL_SMTP_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return false;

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
      ...(replyTo ? { replyTo: { address: replyTo } } : {}),
      subject, text, html,
      signal: AbortSignal.timeout(15000),
    });
    return true;
  } catch (error) {
    console.error(`${kind} email delivery failed.`, error?.code, error?.responseCode, error?.originalCode);
    return false;
  }
}
