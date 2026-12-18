"use server";

import { contactEmailAddress } from "../contact.js";
import { adminSession } from "../server/admin-auth";
import { sendContactReply } from "../server/contact-email";
import { orderIdPattern, shopCall } from "../server/store";

export async function replyToContactMessage(messageId, id, form) {
  if (!(await adminSession())) return { error: "Sign in to Store Admin to reply." };
  if (!process.env.GMAIL_SMTP_USER?.trim() || !process.env.GMAIL_APP_PASSWORD?.trim()) {
    return { error: "Gmail sending is unavailable. Your reply has not been sent." };
  }
  const subject = typeof form.get("subject") === "string" ? form.get("subject").trim() : "";
  const body = typeof form.get("body") === "string" ? form.get("body").trim() : "";
  if (typeof messageId !== "string" || !orderIdPattern.test(messageId) || typeof id !== "string" || !orderIdPattern.test(id) ||
      !subject || subject.length > 160 || /[\r\n]/.test(subject) || !body || body.length > 6000) {
    return { error: "Enter a subject and a message before sending." };
  }

  const result = await shopCall("claimContactReply", { id, messageId, subject, body });
  if (result.status === "missing") return { error: "This contact message could not be found." };
  if (result.status === "conflict") return { error: "This reply request has changed. Start a new reply." };
  if (result.status === "sent") return { success: "Reply sent successfully." };
  if (result.status === "busy" || result.status === "sending") {
    return { error: "A reply is being sent or its delivery is unconfirmed. Check the reply history before trying again.", pending: true };
  }
  if (result.status === "failed" || result.status === "unconfirmed") return { error: "Delivery could not be confirmed. Check Gmail Sent before trying again.", failed: true };

  const email = contactEmailAddress(result.recipient.email);
  const delivered = email ? await sendContactReply({ name: result.recipient.name, email, subject, body }) : false;
  const status = await shopCall("finishContactReply", id, delivered);
  return status === "sent" ? { success: "Reply sent successfully." } :
    { error: email ? "Delivery could not be confirmed. Check Gmail Sent before trying again." : "This contact has an invalid email address.", failed: true };
}
