import { cartEntries, normalizeCart } from "../cart";
import { addressFields, deliveryAddress, emailAddress, phoneNumber } from "../contact";
import { unitDiscount } from "../ecommerce";

export const paymentMethods = [
  { id: "cash", name: "Cash on Delivery", description: "Pay in cash when your order is delivered." },
  { id: "online-demo", name: "Online Payment Demo", description: "Preview online payment without entering card details or moving money." },
];

export const deliveryFields = [
  { name: "name", label: "Full name", autoComplete: "name", maxLength: 100 },
  { name: "email", label: "Email address", type: "email", autoComplete: "email", maxLength: 180 },
  { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel", maxLength: 35 },
  ...addressFields,
];

export function normalizeDelivery(input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const email = emailAddress(input?.email);
  const phone = phoneNumber(input?.phone);
  const address = deliveryAddress(input);
  return name && name.length <= 100 && email && phone && address ? { name, email, phone, ...address } : null;
}

export function isPaymentMethod(method) {
  return paymentMethods.some(({ id }) => id === method);
}

export function orderPricing(cart, lines) {
  const items = cartEntries(normalizeCart(cart, lines), lines).map(({ product, variant, key, quantity }) => ({
    key,
    name: product.name,
    category: product.type,
    variant: variant.label,
    image: product.image,
    imageSrc: variant.imageSrc,
    quantity,
    price: variant.price,
    discount: unitDiscount(product, variant),
    total: variant.price * quantity,
  }));
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const shipping = subtotal === 0 || subtotal > 180 ? 0 : 10;
  return { items, subtotal, shipping, total: subtotal + shipping };
}
