export function emailAddress(value) {
  const email = typeof value === "string" ? value.trim() : "";
  return email.length <= 180 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

export function contactEmailAddress(value) {
  const email = emailAddress(value);
  return /[,;<>:"()\\]/.test(email) ? "" : email;
}

export function phoneNumber(value) {
  const phone = typeof value === "string" ? value.trim() : "";
  return /^[+\d\s().-]{7,35}$/.test(phone) && phone.replace(/\D/g, "").length >= 7 ? phone : "";
}

export const addressFields = [
  { name: "address", label: "Street address", autoComplete: "address-line1", maxLength: 180, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
  { name: "postalCode", label: "Postal code", autoComplete: "postal-code", maxLength: 20 },
  { name: "country", label: "Country", autoComplete: "country-name", maxLength: 100, wide: true },
];

export function deliveryAddress(input) {
  const entries = addressFields.map(({ name, maxLength }) => {
    const value = typeof input?.[name] === "string" ? input[name].trim() : "";
    return [name, value.length <= maxLength ? value : ""];
  });
  return entries.every(([, value]) => value) ? Object.fromEntries(entries) : null;
}

export function addressText(value) {
  return value ? `${value.address}, ${value.city} ${value.postalCode}, ${value.country}` : "";
}
