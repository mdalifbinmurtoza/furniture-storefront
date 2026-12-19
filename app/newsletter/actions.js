"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { emailAddress } from "../contact";
import { sendNewsletterWelcome } from "../server/newsletter-email";
import { shopCall } from "../server/store";

const attempts = new Map();
const digest = (token) => createHash("sha256").update(token).digest("hex");

async function allowSubscription() {
  const request = await headers();
  const ip = request.get("cf-connecting-ip") || request.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const now = Date.now();
  for (const [key, attempt] of attempts) if (attempt.until <= now) attempts.delete(key);
  const attempt = attempts.get(ip) || { count: 0, until: now + 60_000 };
  if (attempt.count >= 10) return false;
  attempt.count++;
  attempts.set(ip, attempt);
  return true;
}

export async function subscribeNewsletter(_state, form) {
  const email = emailAddress(form.get("email")).toLowerCase();
  if (!email) return { error: "Enter a valid email address." };
  if (!(await allowSubscription())) return { error: "Too many attempts. Try again in a minute." };

  const token = randomBytes(32).toString("hex");
  try {
    const added = await shopCall("addNewsletterSubscriber", email, new Date().toISOString(), digest(token));
    if (added) after(() => sendNewsletterWelcome(email, token));
    return {
      message: "Thanks! You’re subscribed to the Furniture. newsletter.",
      ...(added ? { tracking: { eventId: randomUUID(), contact: form.get("trackingConsent") === "yes" ? { email } : null } } : {}),
    };
  } catch (error) {
    console.error("Newsletter subscription failed.", error?.code || error?.name);
    return { error: "We couldn’t save your subscription. Please try again." };
  }
}

export async function unsubscribeNewsletter(form) {
  const token = form.get("token");
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) redirect("/newsletter/unsubscribe");
  await shopCall("removeNewsletterSubscriber", digest(token));
  redirect("/newsletter/unsubscribe?done=1");
}
