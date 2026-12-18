export const signUpEventCookie = "furniture-sign-up-event";
export const signUpConsentCookie = "furniture-sign-up-consent";
const sentEventIds = new Set();

export async function consumeSignUpEvent(loadCustomerData) {
  if (typeof window === "undefined") return false;
  try {
    const prefix = `${signUpEventCookie}=`;
    const eventId = document.cookie.split(";").map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix))?.slice(prefix.length);
    if (!/^[a-f0-9]{32}$/.test(eventId || "") || sentEventIds.has(eventId)) return false;
    sentEventIds.add(eventId);
    let customerData = {};
    try {
      customerData = await loadCustomerData(eventId);
    } catch { /* Registration tracking is independent of contact data availability. */ }
    window.dataLayer = window.dataLayer || [];
    const emptyCustomerData = { customer_data_consent: false, customer_data: null, customer_data_hashed: null, google_user_data: null, meta_user_data: null };
    window.dataLayer.push({ ...emptyCustomerData, ...customerData, customer_data_consent: Boolean(customerData.customer_data), ecommerce: null, event: "sign_up", method: "email", event_id: eventId });
    if (customerData.customer_data) window.dataLayer.push(emptyCustomerData);
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${signUpEventCookie}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    return true;
  } catch {
    return false;
  }
}
