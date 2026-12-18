"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { signInCustomer, signUpCustomer } from "./actions";

export default function CustomerAuthForm({ register, returnTo }) {
  const [state, action, pending] = useActionState(register ? signUpCustomer : signInCustomer, null);
  return (
    <form className="customer-auth-form" action={action}>
      <input type="hidden" name="returnTo" value={returnTo} />
      {register && <label>Full name<input name="name" autoComplete="name" maxLength={100} required /></label>}
      <label>Email address<input type="email" name="email" autoComplete="username" maxLength={180} required /></label>
      {register && <label>Phone number <span className="customer-optional">(optional)</span><input type="tel" name="phone" autoComplete="tel" maxLength={35} /></label>}
      <div className="customer-auth-password">
        <label>
          Password
          <input type="password" name="password" autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 12 : undefined} maxLength={128} required aria-describedby={register ? "password-help" : undefined} />
        </label>
        {register && <small id="password-help">Use at least 12 characters.</small>}
      </div>
      {register && <label>Confirm password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={12} maxLength={128} required /></label>}
      {register && <label className="customer-tracking-consent"><input type="checkbox" name="trackingConsent" value="yes" /><span>Allow Furniture. to use my name, email and phone number for advertising conversion measurement with Google and Meta.</span></label>}
      {state?.error && <p className="customer-form-error" role="alert">{state.error}</p>}
      <button className="pill green-pill" type="submit" disabled={pending}>
        {pending ? "Please wait…" : register ? "Create Account" : "Sign In"} <ArrowRight aria-hidden="true" />
      </button>
    </form>
  );
}
