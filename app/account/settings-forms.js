"use client";

import { useActionState, useState } from "react";
import { addressFields } from "../contact";
import { changeCustomerPassword, removeAddress, saveAddress, saveProfile } from "./actions";
import CustomerAvatar from "./customer-avatar";

function FormError({ state }) {
  return state?.error ? <p className="customer-form-error" role="alert">{state.error}</p> : null;
}

export function ProfileForm({ profile }) {
  const [state, action, pending] = useActionState(saveProfile, null);
  const [fields, setFields] = useState({ name: profile.name, email: profile.email, phone: profile.phone });
  const emailChanged = fields.email.trim().toLowerCase() !== profile.email;

  function field(name) {
    return { name, value: fields[name], onChange: (event) => setFields({ ...fields, [name]: event.target.value }) };
  }

  return (
    <form className="customer-settings-form" action={action}>
      <div className="customer-avatar-input">
        <CustomerAvatar customer={profile} />
        <div>
          <label>Profile photo<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" aria-describedby="avatar-form-help" /></label>
          <small id="avatar-form-help">JPEG, PNG or WebP under 4 MB.</small>
          {profile.avatarVersion && <label className="customer-check-label"><input type="checkbox" name="removeAvatar" /> Remove current photo</label>}
        </div>
      </div>
      <div className="customer-settings-fields">
        <label>Full name<input {...field("name")} autoComplete="name" maxLength={100} required /></label>
        <label>Email address<input {...field("email")} type="email" autoComplete="email" maxLength={180} required /></label>
        <label>Phone number<input {...field("phone")} type="tel" autoComplete="tel" maxLength={35} /></label>
        {emailChanged && <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required /></label>}
      </div>
      <FormError state={state} />
      <button className="pill green-pill" disabled={pending}>{pending ? "Saving…" : "Save Profile"}</button>
    </form>
  );
}

export function AddressForm({ address }) {
  const [state, action, pending] = useActionState(saveAddress, null);
  const [fields, setFields] = useState(address || {});
  return (
    <>
      <form className="customer-settings-form" action={action}>
        <div className="customer-settings-fields">
          {addressFields.map(({ name, label, autoComplete, maxLength, wide }) => (
            <label key={name} className={wide ? "customer-settings-wide" : undefined}>
              {label}
              <input name={name} value={fields[name] || ""} onChange={(event) => setFields({ ...fields, [name]: event.target.value })}
                autoComplete={autoComplete} maxLength={maxLength} required />
            </label>
          ))}
        </div>
        <FormError state={state} />
        <button className="pill green-pill" disabled={pending}>{pending ? "Saving…" : "Save Address"}</button>
      </form>
      {address && <form action={removeAddress} className="customer-remove-address">
        <button className="text-link underlined">Remove Saved Address</button>
      </form>}
    </>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changeCustomerPassword, null);
  return (
    <form className="customer-settings-form" action={action}>
      <label>Current password<input type="password" name="currentPassword" autoComplete="current-password" maxLength={128} required /></label>
      <div className="customer-auth-password">
        <label>New password<input type="password" name="newPassword" autoComplete="new-password" minLength={12} maxLength={128}
          required aria-describedby="new-password-help" /></label>
        <small id="new-password-help">Use at least 12 characters.</small>
      </div>
      <label>Confirm new password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
      <FormError state={state} />
      <button className="pill green-pill" disabled={pending}>{pending ? "Saving…" : "Change Password"}</button>
    </form>
  );
}
