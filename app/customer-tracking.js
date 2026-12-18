import { getCountries, parsePhoneNumberFromString } from "libphonenumber-js";

const countryCodes = getCountries();
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryCode(value) {
  const name = String(value || "").trim().toLowerCase();
  if (name === "uk" || name === "great britain") return "GB";
  if (name === "usa") return "US";
  return countryCodes.find((code) => code.toLowerCase() === name || countryNames.of(code)?.toLowerCase() === name);
}

export function splitCustomerName(value) {
  const [firstName = "", ...lastName] = String(value || "").trim().split(/\s+/);
  return { firstName, lastName: lastName.join(" ") };
}

const normalize = (value) => String(value || "").trim().toLowerCase();

async function sha256(value) {
  if (!value) return "";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function customerTrackingData(delivery, name, consent) {
  if (!consent || !delivery || !globalThis.crypto?.subtle) return {};
  const country = countryCode(delivery.country);
  const phone = parsePhoneNumberFromString(delivery.phone, country);
  const phoneNumber = phone?.isValid() ? phone.number : "";
  const firstName = String(name?.firstName || "").trim();
  const lastName = String(name?.lastName || "").trim();
  const email = normalize(delivery.email);
  const customer_data = {
    first_name: firstName,
    last_name: lastName,
    email,
    phone_number: phoneNumber || String(delivery.phone || "").trim(),
    shipping_address: {
      street: String(delivery.address || "").trim(),
      city: String(delivery.city || "").trim(),
      postal_code: String(delivery.postalCode || "").trim(),
      country: country || String(delivery.country || "").trim(),
    },
  };

  const address = customer_data.shipping_address;
  const googleEmail = email.replace(/^([^@]+)@(gmail\.com|googlemail\.com)$/, (_, local, domain) => `${local.replace(/\./g, "")}@${domain}`);
  const [hashedEmail, hashedPhone, hashedFirst, hashedLast, hashedStreet, hashedCity, hashedPostal, hashedCountry] = await Promise.all([
    sha256(email), sha256(customer_data.phone_number), sha256(normalize(firstName)), sha256(normalize(lastName)),
    sha256(normalize(address.street)), sha256(normalize(address.city)), sha256(normalize(address.postal_code)), sha256(normalize(address.country)),
  ]);
  const customer_data_hashed = {
    email: hashedEmail, phone_number: hashedPhone, first_name: hashedFirst, last_name: hashedLast,
    shipping_address: { street: hashedStreet, city: hashedCity, postal_code: hashedPostal, country: hashedCountry },
  };
  const google_user_data = {
    sha256_email_address: await sha256(googleEmail),
    ...(phoneNumber ? { sha256_phone_number: hashedPhone } : {}),
    ...(country && firstName && lastName ? { address: {
      sha256_first_name: hashedFirst, sha256_last_name: hashedLast,
      street: address.street, city: address.city, postal_code: address.postal_code, country,
    } } : {}),
  };
  const metaName = (value) => normalize(value).replace(/[^\p{L}\p{N}]/gu, "");
  const meta_user_data = Object.fromEntries((await Promise.all([
    ["em", sha256(email)], ["ph", sha256(phoneNumber.replace(/\D/g, ""))],
    ["fn", sha256(metaName(firstName))], ["ln", sha256(metaName(lastName))],
    ["ct", sha256(metaName(address.city))], ["zp", sha256(normalize(address.postal_code).replace(/[\s-]/g, ""))],
    ["country", sha256(country?.toLowerCase() || "")],
  ].map(async ([key, hash]) => [key, await hash]))).filter(([, value]) => value));
  return { customer_data, customer_data_hashed, google_user_data, meta_user_data };
}

export async function signUpCustomerTrackingData(contact) {
  if (!contact || !globalThis.crypto?.subtle) return {};
  const name = String(contact.name || "").trim();
  const data = await customerTrackingData(contact, splitCustomerName(name), true);
  const { shipping_address: _rawAddress, ...customer_data } = data.customer_data;
  const { shipping_address: _hashedAddress, ...customer_data_hashed } = data.customer_data_hashed;
  return {
    customer_data: { name, ...customer_data },
    customer_data_hashed: { name: await sha256(normalize(name)), ...customer_data_hashed },
    google_user_data: data.google_user_data,
    meta_user_data: data.meta_user_data,
  };
}
