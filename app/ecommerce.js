import { cartEntries, cartKey } from "./cart.js";

export const ecommerceCurrency = "USD";

export function unitDiscount(product, variant) {
  return Math.max(0, Math.round(((product.original || variant.price) - variant.price) * 100) / 100);
}

export function productItem(product, variant = product.variants[0], quantity = 1, extra = {}) {
  return {
    item_id: cartKey(product, variant),
    item_name: product.name,
    affiliation: "Furniture.",
    item_category: product.type,
    item_variant: variant.label,
    price: variant.price,
    discount: unitDiscount(product, variant),
    quantity,
    ...extra,
  };
}

export function listItems(products, list) {
  return products.map((product, index) => productItem(product, product.variants[0], 1, { ...list, index }));
}

export function cartItems(cart, lines) {
  return cartEntries(cart, lines).map(({ product, variant, quantity }) => productItem(product, variant, quantity));
}

export function summaryItems(summary) {
  return summary.items.map(({ key, name, category, variant, price, discount, quantity }) => ({
    item_id: key,
    item_name: name,
    affiliation: "Furniture.",
    ...(category ? { item_category: category } : {}),
    item_variant: variant,
    price,
    ...(Number.isFinite(discount) ? { discount } : {}),
    quantity,
  }));
}

export function itemsValue(items) {
  return Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
}

export function pushEcommerce(event, ecommerce, parameters = {}) {
  if (typeof window === "undefined" || !ecommerce.items?.length) return false;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({ ...parameters, event, ecommerce: { currency: ecommerceCurrency, ...ecommerce } });
    return true;
  } catch {
    // Analytics must never interrupt shopping or checkout.
    return false;
  }
}

export function trackItems(event, items, details = {}) {
  return pushEcommerce(event, { value: itemsValue(items), items, ...details });
}

export function trackWhatsAppClick(product, variant, quantity) {
  if (typeof window === "undefined") return false;
  try {
    const image = variant.imageSrc || product.imageSrc;
    const item = productItem(product, variant, quantity, {
      product_id: product.id,
      variant_id: variant.id,
      item_color: variant.color,
      original_price: product.original || variant.price,
      stock: variant.stock,
      item_url: new URL(`/products/${encodeURIComponent(product.id)}`, window.location.origin).href,
      ...(image ? { image_url: new URL(image, window.location.origin).href } : {}),
      description: product.description || "",
      materials: product.materials || "",
      care: product.care || "",
      ...(product.rating ? { rating: Number(product.rating) } : {}),
    });
    const eventId = globalThis.crypto?.randomUUID?.();
    return pushEcommerce("whatsapp_button_click", { value: itemsValue([item]), items: [item] }, eventId ? { event_id: eventId } : {});
  } catch {
    // Analytics must never prevent the WhatsApp link from opening.
    return false;
  }
}

const checkoutTrackingKey = "furniture-ecommerce-checkout";
const purchaseStorageKey = "furniture-ecommerce-purchases";
const sentPurchases = new Set();

export function resetCheckoutTracking() {
  try { sessionStorage.removeItem(checkoutTrackingKey); } catch { /* Best effort. */ }
}

export function trackCheckoutStart(mode, summary) {
  const items = summaryItems(summary);
  const signature = JSON.stringify([mode, items.map(({ item_id, quantity, price }) => [item_id, quantity, price])]);
  try {
    if (sessionStorage.getItem(checkoutTrackingKey) === signature) return;
  } catch { /* Continue if storage is unavailable. */ }
  if (trackItems("begin_checkout", items)) {
    try { sessionStorage.setItem(checkoutTrackingKey, signature); } catch { /* Best effort. */ }
  }
}

export function trackPurchase(receipt, customerData = {}) {
  if (!receipt?.id || !receipt.summary?.items?.length || sentPurchases.has(receipt.id)) return;
  let previous = [];
  try {
    const saved = JSON.parse(localStorage.getItem(purchaseStorageKey));
    if (Array.isArray(saved)) previous = saved;
    if (previous.includes(receipt.id)) return;
  } catch { /* The in-memory set still protects against repeated submissions. */ }

  const items = summaryItems(receipt.summary);
  const demo = receipt.paymentMethod === "online-demo";
  if (pushEcommerce("purchase", {
    transaction_id: receipt.id,
    value: itemsValue(items),
    tax: 0,
    shipping: receipt.summary.shipping,
    items,
  }, { demo_order: demo, payment_type: demo ? "Online Payment Demo" : "Cash on Delivery", customer_data_consent: Boolean(customerData.customer_data), ...customerData })) {
    sentPurchases.add(receipt.id);
    try {
      window.dataLayer.push({ customer_data_consent: false, customer_data: null, customer_data_hashed: null, google_user_data: null, meta_user_data: null });
    } catch { /* Best effort. */ }
    try { localStorage.setItem(purchaseStorageKey, JSON.stringify([...previous, receipt.id].slice(-200))); } catch { /* Best effort. */ }
    resetCheckoutTracking();
  }
}
