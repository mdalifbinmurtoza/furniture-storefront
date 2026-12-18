"use client";

import { useActionState } from "react";
import { Mail } from "lucide-react";
import { subscribeNewsletter } from "./actions";

export default function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  return (
    <>
      <form className="newsletter-form" action={action}>
        <label>
          <span><Mail aria-hidden="true" /></span>
          <input name="email" type="email" autoComplete="email" aria-label="Email address" placeholder="Enter Email Address" maxLength={180} required />
        </label>
        <button className="pill yellow-pill" type="submit" disabled={pending}>{pending ? "Subscribing…" : "Subscribe"}</button>
      </form>
      {state?.error && <p className="newsletter-status" role="alert">{state.error}</p>}
      {state?.message && <p className="newsletter-status" role="status">{state.message}</p>}
    </>
  );
}
