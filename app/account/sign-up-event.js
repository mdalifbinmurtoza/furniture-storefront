export const signUpEventCookie = "furniture-sign-up-event";
const sentEventIds = new Set();

export function consumeSignUpEvent() {
  if (typeof window === "undefined") return false;
  try {
    const prefix = `${signUpEventCookie}=`;
    const eventId = document.cookie.split(";").map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix))?.slice(prefix.length);
    if (!/^[a-f0-9]{32}$/.test(eventId || "") || sentEventIds.has(eventId)) return false;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null, event: "sign_up", method: "email", event_id: eventId });
    sentEventIds.add(eventId);
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${signUpEventCookie}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    return true;
  } catch {
    return false;
  }
}
