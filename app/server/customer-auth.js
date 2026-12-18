import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { shopCall } from "./store";

const cookieName = "furniture-customer";
const sessionSeconds = 7 * 24 * 60 * 60;
const digest = (token) => createHash("sha256").update(token).digest("hex");
const validToken = (token) => /^[a-f\d]{64}$/.test(token || "");

export async function currentCustomer() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!validToken(token)) return null;
  return shopCall("currentCustomer", digest(token), Date.now());
}

export function registerCustomer(name, email, password, phone) {
  return shopCall("registerCustomer", name, email, password, phone);
}

export function authenticateCustomer(email, password) {
  return shopCall("authenticateCustomer", email, password);
}

export async function startCustomerSession(id) {
  const jar = await cookies();
  const previous = jar.get(cookieName)?.value;
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  await shopCall("startCustomerSession", id, digest(token), validToken(previous) ? digest(previous) : null, now + sessionSeconds * 1000, now);
  jar.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.FURNITURE_WORKERS_BUILD === "1" || (await headers()).get("x-forwarded-proto") === "https",
    sameSite: "lax",
    maxAge: sessionSeconds,
    path: "/",
  });
}

export async function endCustomerSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (validToken(token)) await shopCall("endCustomerSession", digest(token));
  jar.set(cookieName, "", { path: "/", maxAge: 0 });
}
