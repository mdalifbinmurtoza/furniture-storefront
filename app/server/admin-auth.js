import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { shopCall } from "./store";

const cookieName = "furniture-admin";
const sessionSeconds = 12 * 60 * 60;
const digest = (token) => createHash("sha256").update(token).digest("hex");

export function hasAdmin() {
  return shopCall("hasAdmin");
}

export async function localSetupAllowed() {
  const host = (await headers()).get("host") || "";
  return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
}

export function createAdmin(password) {
  return shopCall("createAdmin", password);
}

export function checkPassword(password) {
  return shopCall("checkAdminPassword", password);
}

export async function adminSession() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  return shopCall("adminSession", digest(token), Date.now());
}

export async function startSession() {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  await shopCall("startAdminSession", digest(token), now + sessionSeconds * 1000, now);
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.FURNITURE_WORKERS_BUILD === "1" || (await headers()).get("x-forwarded-proto") === "https",
    sameSite: "strict",
    maxAge: sessionSeconds,
    path: "/admin",
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await shopCall("endAdminSession", digest(token));
  jar.set(cookieName, "", { path: "/admin", maxAge: 0 });
}
