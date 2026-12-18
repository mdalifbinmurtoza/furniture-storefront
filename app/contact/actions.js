"use server";

import { randomUUID } from "node:crypto";
import { emailAddress } from "../contact.js";
import { shopCall } from "../server/store";
import { contactTopics } from "./topics";

export async function submitContactMessage(_state, form) {
  const read = (key) => typeof form.get(key) === "string" ? form.get(key).trim() : "";
  const name = read("name");
  const email = emailAddress(read("email")).toLowerCase();
  const topic = read("topic");
  const orderReference = read("orderReference");
  const message = read("message");

  if (read("website")) return { error: "Your message could not be submitted. Please try again." };
  if (!name || name.length > 120 || !email || !Object.hasOwn(contactTopics, topic) ||
      orderReference.length > 80 || message.length < 10 || message.length > 3000) {
    return { error: "Please enter your name, a valid email, a topic, and a message of 10–3000 characters." };
  }

  try {
    const saved = await shopCall("addContactMessage", {
      id: randomUUID(), name, email, topic, orderReference, message,
    });
    return saved ? { success: "Thank you! Your message has been received by the Furniture. team." } :
      { error: "You’ve sent several messages recently. Please try again in a few minutes." };
  } catch (error) {
    console.error("Contact message could not be saved.", error?.code || error?.name);
    return { error: "We couldn’t send your message. Please try again." };
  }
}
