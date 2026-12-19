"use client";

import { useActionState, useEffect } from "react";
import { Mail } from "lucide-react";
import { subscribeNewsletter } from "./actions";
import { trackLead } from "../lead-tracking";

export default function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  useEffect(() => { trackLead("newsletter_subscribe", state?.tracking); }, [state]);
  return (
    <>
      <form className="newsletter-form" action={action}>
        <div className="newsletter-form-fields">
          <label>
            <span><Mail aria-hidden="true" /></span>
            <input name="email" type="email" autoComplete="email" aria-label="Email address" placeholder="Enter Email Address" maxLength={180} required />
          </label>
          <button className="pill yellow-pill" type="submit" disabled={pending}>{pending ? "Subscribing…" : "Subscribe"}</button>
        </div>
        <label className="checkout-tracking-consent newsletter-tracking-consent"><input type="checkbox" name="trackingConsent" value="yes" /><span>Allow Furniture. to use my email for advertising conversion measurement with Google and Meta.</span></label>
      </form>
      {state?.error && <p className="newsletter-status" role="alert">{state.error}</p>}
      {state?.message && <p className="newsletter-status" role="status">{state.message}</p>}
    </>
  );
}
