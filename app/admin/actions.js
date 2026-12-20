"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { orderStatuses } from "../order-status";
import {
  adminSession, checkPassword, createAdmin, endSession, hasAdmin, localSetupAllowed, startSession,
} from "../server/admin-auth";
import { changeOrderStatus, orderIdPattern, readProduct, shopCall, writeProduct } from "../server/store";
import { imageType } from "../server/image-type";
import { sendOrderStatusEmail } from "../server/order-status-email";

let failures = 0;
let cooldown = 0;

export async function signIn(_state, form) {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return { error: "Enter a password between 12 and 128 characters." };
  }
  if (!(await hasAdmin())) {
    if (!(await localSetupAllowed())) return { error: "Open the local preview to set your admin password." };
    if (password !== form.get("confirmPassword")) return { error: "The passwords do not match." };
    if (!(await createAdmin(password))) return { error: "The password has already been set. Refresh and sign in." };
  } else {
    if (Date.now() < cooldown) return { error: "Too many attempts. Try again in one minute." };
    if (!(await checkPassword(password))) {
      if (++failures >= 5) {
        cooldown = Date.now() + 60_000;
        failures = 0;
      }
      return { error: "Incorrect password." };
    }
  }
  failures = 0;
  await startSession();
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin");
}

function text(form, field, limit) {
  const value = form.get(field);
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function slug(value) {
  // Leave room for the product suffix and variant UUID in catalogue item IDs.
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 54);
}

function urlIsAllowed(value) {
  if (!value) return true;
  if (/^\/(?:images|api\/product-images)\/[a-zA-Z0-9/_.-]+$/.test(value)) return !value.split("/").includes("..");
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

async function getPhoto(file) {
  if (!file?.size) return null;
  if (file.size > 4_000_000) throw new Error("Choose an image smaller than 4 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  const type = imageType(data);
  if (type) return { type, data };
  throw new Error("Choose a JPEG, PNG, or WebP image.");
}

function priceInput(value) {
  const amount = Number(value);
  return typeof value === "string" && /^\d{1,6}(\.\d{1,2})?$/.test(value) && amount > 0 ? amount : null;
}

function readVariants(form, existing) {
  const ids = form.getAll("variantId");
  const labels = form.getAll("label");
  const colors = form.getAll("color");
  const prices = form.getAll("price");
  const stocks = form.getAll("stock");
  const images = form.getAll("variantImage");
  const used = new Set();
  const names = new Set();
  if (ids.length < 1 || ids.length > 40 || [labels, colors, prices, stocks, images].some((values) => values.length !== ids.length)) {
    throw new Error("Add between 1 and 40 variations.");
  }
  return ids.map((id, index) => {
    const old = existing?.variants.find((item) => item.id === id);
    const key = old?.id || randomUUID();
    const label = typeof labels[index] === "string" ? labels[index].trim() : "";
    const color = colors[index];
    const price = priceInput(prices[index]);
    const stock = Number(stocks[index]);
    const imageSrc = typeof images[index] === "string" ? images[index].trim() : "";
    if (!label || label.length > 80 || names.has(label.toLowerCase()) || used.has(key) ||
        typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color) || price === null ||
        typeof stocks[index] !== "string" || !/^\d{1,7}$/.test(stocks[index]) || stock > 1_000_000 ||
        imageSrc.length > 1000 || !urlIsAllowed(imageSrc)) {
      throw new Error("Use unique variation names, valid prices, and whole stock quantities.");
    }
    names.add(label.toLowerCase());
    used.add(key);
    return { id: key, label, color, price, stock, imageSrc };
  });
}

export async function saveProduct(_state, form) {
  if (!(await adminSession())) redirect("/admin");
  const id = text(form, "id", 120);
  const entry = id ? await readProduct(id) : null;
  const revision = id ? Number(form.get("revision")) : null;
  if (id && (!entry || entry.revision !== revision)) return { error: "This product changed. Refresh before editing it again." };
  const name = text(form, "name", 120);
  const type = text(form, "type", 60);
  const description = text(form, "description", 4000);
  const imageSrc = text(form, "imageSrc", 1000);
  if (!name || !type || !description || !urlIsAllowed(imageSrc)) {
    return { error: "Enter a name, category, description, and a valid image URL if using one." };
  }

  let photo, variants;
  try {
    variants = readVariants(form, entry?.product);
    photo = await getPhoto(form.get("photo"));
  } catch (error) {
    return { error: error.message };
  }
  const price = variants[0].price;
  const original = text(form, "original", 20) ? priceInput(form.get("original")) : price;
  if (original === null || original < price) return { error: "Enter a regular price at least as high as the first variation’s price." };
  const groups = form.getAll("groups").filter((value) => ["latest", "best", "featured"].includes(value));
  const product = {
    ...entry?.product,
    id: id || (slug(name) || "product") + "-" + randomUUID().slice(0, 8),
    name, type, description, imageSrc, variants, price, original, groups,
    materials: text(form, "materials", 400),
    care: text(form, "care", 400),
  };
  if (!(await writeProduct(product, revision, photo))) return { error: "Stock or product details changed. Refresh and try again." };
  revalidatePath("/", "layout");
  redirect("/admin?" + (id ? "notice=updated" : "notice=added"));
}

export async function deleteProduct(_state, form) {
  if (!(await adminSession())) redirect("/admin");
  const id = text(form, "id", 120);
  const revision = Number(form.get("revision"));
  if (!(await shopCall("deleteProduct", id, revision))) {
    return { error: "This product changed. Refresh and try again." };
  }
  revalidatePath("/", "layout");
  redirect("/admin?notice=deleted");
}

export async function setOrderStatus(_state, form) {
  if (!(await adminSession())) redirect("/admin");
  const id = text(form, "id", 64);
  const status = text(form, "status", 20);
  if (!orderIdPattern.test(id) || !Object.hasOwn(orderStatuses, status)) {
    return { error: "This order’s status could not be updated." };
  }
  const result = await changeOrderStatus(id, status);
  if (!result) return { error: "This order’s status could not be updated." };
  if (result.notification) after(() => sendOrderStatusEmail(result.notification));
  revalidatePath("/", "layout");
  redirect("/admin?view=orders&order=" + id + "&notice=status");
}
