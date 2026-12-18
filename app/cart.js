export const storageKey = "furniture-storefront-v1";

export function readShopStorage() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

export function cartKey(product, variant = product.variants[0]) {
  return variant.id === product.legacyVariantId ? product.id : `${product.id}:${variant.id}`;
}

export function catalogLines(products) {
  return new Map(products.flatMap((product) => product.variants.map((variant) => [
    cartKey(product, variant), { product, variant },
  ])));
}

export function cartEntries(cart, lines) {
  return [...lines].flatMap(([key, item]) => cart[key] ? [{ ...item, key, quantity: cart[key] }] : []);
}

export function normalizeCart(value, lines) {
  return Object.fromEntries([...lines].flatMap(([key, { variant }]) => {
    const quantity = value?.[key];
    return Number.isInteger(quantity) && quantity > 0 && variant.stock
      ? [[key, Math.min(quantity, variant.stock)]]
      : [];
  }));
}

export function setCartQuantity(cart, key, quantity, lines) {
  const stock = lines.get(key)?.variant.stock;
  if (stock === undefined) return cart;
  const next = { ...cart };
  if (stock > 0 && quantity > 0) next[key] = Math.min(stock, quantity);
  else delete next[key];
  return next;
}
