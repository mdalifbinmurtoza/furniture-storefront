"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { deliveryAddress, emailAddress, phoneNumber } from "../contact";
import { authenticateCustomer, currentCustomer, endCustomerSession, registerCustomer, startCustomerSession } from "../server/customer-auth";
import { readCustomerProfile, replaceCustomerPassword, updateCustomerAddress, updateCustomerProfile } from "../server/customer-profile";
import { imageType } from "../server/image-type";
import { sendWelcomeEmail } from "../server/welcome-email";
import { customerDestination } from "./return-to";
import { signUpConsentCookie, signUpEventCookie } from "./sign-up-event";

const attempts = new Map();

async function allowAttempt(action, email, limit) {
  const request = await headers();
  const ip = request.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const now = Date.now();
  for (const [key, record] of attempts) if (record.until <= now) attempts.delete(key);
  const keys = [`${action}:ip:${ip}`, `${action}:email:${email}`];
  if (keys.some((key, index) => (attempts.get(key)?.count || 0) >= (index === 0 ? limit * 4 : limit))) return false;
  for (const key of keys) {
    const record = attempts.get(key) || { count: 0, until: now + 60_000 };
    record.count += 1;
    attempts.set(key, record);
  }
  return true;
}

function credentials(form) {
  const password = form.get("password");
  const email = emailAddress(form.get("email")).toLowerCase();
  if (!email || !validPassword(password)) return null;
  return { email, password };
}

function validPassword(value) {
  return typeof value === "string" && value.length >= 12 && value.length <= 128;
}

export async function signInCustomer(_state, form) {
  const input = credentials(form);
  if (!input) return { error: "Enter your email and password." };
  if (!(await allowAttempt("login", input.email, 8))) return { error: "Too many attempts. Try again in one minute." };
  const customerId = await authenticateCustomer(input.email, input.password);
  if (!customerId) return { error: "Email or password is incorrect." };
  await startCustomerSession(customerId);
  redirect(customerDestination(form.get("returnTo")));
}

export async function signUpCustomer(_state, form) {
  const input = credentials(form);
  const rawName = form.get("name");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const rawPhone = form.get("phone");
  const phone = phoneNumber(rawPhone);
  if (!input || !name || name.length > 100) return { error: "Enter your name, a valid email, and a password with 12 to 128 characters." };
  if (typeof rawPhone === "string" && rawPhone.trim() && !phone) return { error: "Enter a valid phone number." };
  if (input.password !== form.get("confirmPassword")) return { error: "The passwords do not match." };
  if (!(await allowAttempt("register", input.email, 5))) return { error: "Too many attempts. Try again in one minute." };
  const customerId = await registerCustomer(name, input.email, input.password, phone);
  if (!customerId) return { error: "An account already uses this email. Sign in to continue." };
  await startCustomerSession(customerId);
  // A short-lived, non-identifying marker survives the server redirect to the account or checkout.
  try {
    const jar = await cookies();
    const eventId = randomBytes(16).toString("hex");
    const options = {
      secure: process.env.FURNITURE_WORKERS_BUILD === "1" || (await headers()).get("x-forwarded-proto") === "https",
      sameSite: "lax",
      path: "/",
      maxAge: 120,
    };
    if (form.get("trackingConsent") === "yes") {
      jar.set(signUpConsentCookie, `${eventId}:${customerId}`, { ...options, httpOnly: true });
    }
    jar.set(signUpEventCookie, eventId, { ...options, httpOnly: false });
  } catch (error) {
    console.error("Sign-up tracking marker could not be saved.", error?.code || error?.name);
  }
  after(() => sendWelcomeEmail({ name, email: input.email }));
  revalidatePath("/admin");
  redirect(customerDestination(form.get("returnTo")));
}

export async function readSignUpTrackingContact(eventId) {
  if (typeof eventId !== "string" || !/^[a-f0-9]{32}$/.test(eventId)) return null;
  const jar = await cookies();
  const consentMarker = jar.get(signUpConsentCookie)?.value;
  if (jar.get(signUpEventCookie)?.value !== eventId || !consentMarker?.startsWith(`${eventId}:`)) return null;
  const customer = await currentCustomer();
  if (!customer || consentMarker !== `${eventId}:${customer.id}`) return null;
  jar.delete(signUpConsentCookie);
  const profile = await readCustomerProfile(customer.id);
  return profile ? { name: profile.name, email: profile.email, phone: profile.phone } : null;
}

export async function signOutCustomer() {
  await endCustomerSession();
  redirect("/account/login");
}

async function resizeAvatar(file) {
  if (!file?.size) return undefined;
  if (file.size > 4_000_000 || typeof file.arrayBuffer !== "function") throw new Error("Choose a profile photo under 4 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (!imageType(data)) throw new Error("Choose a valid JPEG, PNG, or WebP image.");
  if (process.env.FURNITURE_WORKERS_BUILD === "1") return data;
  try {
    // Resolve the native image processor from the running Node project.
    const loadNative = createRequire(join(process.cwd(), "package.json"));
    const sharp = loadNative("sharp");
    const processor = sharp(data, { limitInputPixels: 20_000_000 });
    const { format } = await processor.metadata();
    if (!["jpeg", "png", "webp"].includes(format)) throw new Error("Unsupported image");
    return await processor.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 84 }).toBuffer();
  } catch {
    throw new Error("Choose a valid JPEG, PNG, or WebP image.");
  }
}

export async function saveProfile(_state, form) {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  const rawName = form.get("name");
  const rawPhone = form.get("phone");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const email = emailAddress(form.get("email")).toLowerCase();
  const phone = phoneNumber(rawPhone);
  if (!name || name.length > 100 || !email || (typeof rawPhone === "string" && rawPhone.trim() && !phone)) {
    return { error: "Enter a valid name, email, and phone number." };
  }
  const currentPassword = form.get("currentPassword");
  if (email !== customer.email) {
    if (!validPassword(currentPassword)) return { error: "Enter your current password to change your email." };
    if (!(await allowAttempt("profile", customer.email, 8))) return { error: "Too many attempts. Try again in one minute." };
  }
  let avatar;
  try {
    avatar = await resizeAvatar(form.get("avatar"));
  } catch (error) {
    return { error: error.message };
  }
  if (avatar === undefined && form.get("removeAvatar") === "on") avatar = null;
  const result = await updateCustomerProfile(customer.id, { name, email, phone, avatar, currentPassword: validPassword(currentPassword) ? currentPassword : null });
  if (result.error) return result;
  if (result.emailChanged) await startCustomerSession(customer.id);
  revalidatePath("/account", "layout");
  revalidatePath("/admin");
  redirect("/account/profile?notice=profile");
}

export async function saveAddress(_state, form) {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  const address = deliveryAddress(Object.fromEntries(form));
  if (!address) return { error: "Complete each delivery address field." };
  await updateCustomerAddress(customer.id, address);
  revalidatePath("/account", "layout");
  revalidatePath("/checkout");
  revalidatePath("/admin");
  redirect("/account/profile?notice=address#delivery-address");
}

export async function removeAddress() {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  await updateCustomerAddress(customer.id, null);
  revalidatePath("/account", "layout");
  revalidatePath("/checkout");
  revalidatePath("/admin");
  redirect("/account/profile?notice=address-removed#delivery-address");
}

export async function changeCustomerPassword(_state, form) {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  const currentPassword = form.get("currentPassword");
  const password = form.get("newPassword");
  if (!validPassword(currentPassword) || !validPassword(password)) return { error: "Enter your current password and a new password with at least 12 characters." };
  if (password !== form.get("confirmPassword")) return { error: "The new passwords do not match." };
  if (password === currentPassword) return { error: "Choose a different password." };
  if (!(await allowAttempt("password", customer.email, 8))) return { error: "Too many attempts. Try again in one minute." };
  if (!(await replaceCustomerPassword(customer.id, currentPassword, password))) return { error: "Your current password is incorrect." };
  await startCustomerSession(customer.id);
  redirect("/account/profile?notice=password");
}
