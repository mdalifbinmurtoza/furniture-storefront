import { normalizeCart, readShopStorage, storageKey } from "../cart";

const quickBuyKey = "furniture-checkout-buy-now";
const draftKey = "furniture-checkout-draft";
const receiptKey = "furniture-checkout-receipt";

function read(storage, key) {
  try {
    return JSON.parse(window[storage].getItem(key));
  } catch {
    return null;
  }
}

export function checkoutHref(mode) {
  return mode === "buy-now" ? "/checkout?mode=buy-now" : "/checkout";
}

export function startQuickBuy(key, quantity, lines) {
  const cart = normalizeCart({ [key]: quantity }, lines);
  if (cart[key] !== quantity || !Object.keys(cart).length) return false;
  try {
    sessionStorage.setItem(quickBuyKey, JSON.stringify(cart));
    return true;
  } catch {
    return false;
  }
}

export function readCheckoutCart(mode, lines) {
  const data = mode === "buy-now" ? read("sessionStorage", quickBuyKey) : readShopStorage().cart;
  return normalizeCart(data, lines);
}

export function readDraft() {
  return read("sessionStorage", draftKey);
}

export function saveDraft(draft) {
  sessionStorage.setItem(draftKey, JSON.stringify(draft));
}

export function readReceipt(customerId) {
  const saved = read("sessionStorage", receiptKey);
  if (!saved) return null;
  if (saved.receipt) return saved.customerId === customerId ? saved.receipt : null;
  return customerId === null ? saved : null;
}

export function completeCheckout(draft, receipt) {
  sessionStorage.setItem(receiptKey, JSON.stringify({ customerId: draft.customerId ?? null, receipt }));
  if (draft.mode === "buy-now") {
    sessionStorage.removeItem(quickBuyKey);
  } else {
    const current = readShopStorage();
    if (current.lastCheckoutId !== receipt.id) {
      const cart = { ...current.cart };
      for (const { key, quantity } of receipt.summary.items) {
        if (cart[key] > quantity) cart[key] -= quantity;
        else delete cart[key];
      }
      localStorage.setItem(storageKey, JSON.stringify({ ...current, cart, lastCheckoutId: receipt.id }));
    }
  }
  sessionStorage.removeItem(draftKey);
}
