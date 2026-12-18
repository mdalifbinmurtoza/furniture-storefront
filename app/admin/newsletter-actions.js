"use server";

import { emailAddress } from "../contact";
import { adminSession } from "../server/admin-auth";
import { sendNewsletterCampaign } from "../server/newsletter-email";
import { orderIdPattern, shopCall } from "../server/store";

const emailConfigured = () => Boolean(process.env.GMAIL_SMTP_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim());

export async function startNewsletterCampaign(id, audience, form) {
  if (!(await adminSession())) return { error: "Sign in to Store Admin to send a newsletter." };
  if (!emailConfigured()) {
    return { error: "Configure Gmail sending before sending a newsletter." };
  }

  const subject = String(form.get("subject") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  const addresses = audience === "all" ? null : [...new Set(form.getAll("emails").map((value) => emailAddress(value).toLowerCase()).filter(Boolean))];
  if (typeof id !== "string" || !orderIdPattern.test(id) || !["all", "selected"].includes(audience) ||
      !subject || subject.length > 160 || /[\r\n]/.test(subject) || !message || message.length > 6000) {
    return { error: "Enter a subject and message before sending." };
  }
  if (addresses && !addresses.length) return { error: "Select at least one subscriber." };

  const result = await shopCall("createNewsletterCampaign", { id, subject, message, addresses });
  return result.campaign ? result : { error: "There are no active subscribers in this selection." };
}

export async function sendNextNewsletterEmail(id) {
  if (!(await adminSession())) return { error: "Sign in to Store Admin to resume sending." };
  if (!emailConfigured()) return { error: "Configure Gmail sending before resuming the newsletter." };
  if (typeof id !== "string" || !orderIdPattern.test(id)) return { error: "This newsletter could not be found." };
  const { campaign, recipient } = await shopCall("claimNewsletterRecipient", id);
  if (!recipient) return campaign ? { campaign, waiting: true } : { error: "This newsletter could not be found." };
  const delivered = await sendNewsletterCampaign(recipient);
  return { campaign: await shopCall("finishNewsletterRecipient", id, recipient.email, delivered) };
}
