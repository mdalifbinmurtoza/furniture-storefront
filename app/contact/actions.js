"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { contactEmailAddress } from "../contact.js";
import { sendContactNotification } from "../server/contact-email";
import { shopCall } from "../server/store";
import { contactTopics } from "./topics";
import { splitCustomerName } from "../customer-tracking";

const attempts = new Map();

async function allowContactMessage() {
  const request = await headers();
  const ip = request.get("cf-connecting-ip") || request.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const now = Date.now();
  for (const [key, attempt] of attempts) if (attempt.until <= now) attempts.delete(key);
  const attempt = attempts.get(ip) || { count: 0, until: now + 5 * 60_000 };
  if (attempt.count >= 5) return false;
  attempt.count++;
  attempts.set(ip, attempt);
  return true;
}

export async function submitContactMessage(_state, form) {
  const read = (key) => typeof form.get(key) === "string" ? form.get(key).trim() : "";
  const { firstName, lastName } = form.has("firstName") ? { firstName: read("firstName"), lastName: read("lastName") } : splitCustomerName(read("name"));
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const email = contactEmailAddress(read("email")).toLowerCase();
  const topic = read("topic");
  const orderReference = read("orderReference");
  const message = read("message");

  if (read("website")) return { error: "Your message could not be submitted. Please try again." };
  if (!firstName || name.length > 120 || !email || !Object.hasOwn(contactTopics, topic) ||
      orderReference.length > 80 || message.length < 10 || message.length > 3000) {
    return { error: "Please enter your name, a valid email, a topic, and a message of 10–3000 characters." };
  }
  if (!(await allowContactMessage())) return { error: "Too many messages from this connection. Please try again in a few minutes." };

  try {
    const inquiry = { id: randomUUID(), name, email, topic, orderReference, message };
    const saved = await shopCall("addContactMessage", inquiry);
    if (saved) after(async () => {
      const delivered = await sendContactNotification(inquiry);
      try {
        await shopCall("finishContactNotification", inquiry.id, delivered);
      } catch (error) {
        console.error("Contact notification status could not be saved.", error?.code || error?.name);
      }
    });
    return saved ? {
      success: "Thank you! Your message has been received by the Furniture. team.",
      tracking: { eventId: randomUUID(), contact: form.get("trackingConsent") === "yes" ? { firstName, lastName, email } : null },
    } :
      { error: "You’ve sent several messages recently. Please try again in a few minutes." };
  } catch (error) {
    console.error("Contact message could not be saved.", error?.code || error?.name);
    return { error: "We couldn’t send your message. Please try again." };
  }
}
