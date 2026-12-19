import { leadCustomerTrackingData } from "./customer-tracking.js";

const sentEventIds = new Set();
const emptyCustomerData = { customer_data_consent: false, customer_data: null, customer_data_hashed: null, google_user_data: null, meta_user_data: null };

export async function trackLead(event, tracking) {
  if (typeof window === "undefined" || !tracking?.eventId || sentEventIds.has(tracking.eventId)) return;
  sentEventIds.add(tracking.eventId);
  let customerData = {};
  try {
    customerData = await leadCustomerTrackingData(tracking.contact);
  } catch { /* The conversion event can still be sent without customer data. */ }
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ...emptyCustomerData });
    window.dataLayer.push({ ...emptyCustomerData, ...customerData, customer_data_consent: Boolean(customerData.customer_data), ecommerce: null, event, event_id: tracking.eventId });
    if (customerData.customer_data) window.dataLayer.push({ ...emptyCustomerData });
  } catch { /* Analytics must never interrupt form submissions. */ }
}
