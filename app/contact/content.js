"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, CircleHelp, Headphones, Mail, PackageCheck, Send } from "lucide-react";
import { Photo } from "../store-ui";
import { submitContactMessage } from "./actions";
import { contactTopics } from "./topics";
import { trackLead } from "../lead-tracking";

const initialFields = { firstName: "", lastName: "", email: "", topic: "general", orderReference: "", message: "" };

function ContactForm() {
  const [state, action, pending] = useActionState(submitContactMessage, null);
  const [fields, setFields] = useState(initialFields);

  useEffect(() => {
    if (state?.success) {
      trackLead("contact", state.tracking);
      setFields(initialFields);
    }
  }, [state]);

  function update(event) {
    const { name, value } = event.currentTarget;
    setFields((current) => ({ ...current, [name]: value }));
  }

  return (
    <form className="contact-form" action={action}>
      <h2>Send us a message</h2>
      <p>Tell us how we can help and leave your email so our team can reply.</p>
      <fieldset disabled={pending}>
        <div className="contact-fields">
          <label>First name<input name="firstName" autoComplete="given-name" placeholder="First name" value={fields.firstName} onChange={update} maxLength={120} required /></label>
          <label><span className="contact-field-label">Last name <small>(optional)</small></span><input name="lastName" autoComplete="family-name" placeholder="Last name" value={fields.lastName} onChange={update} maxLength={120} /></label>
          <label className="contact-field-full">Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.com" value={fields.email} onChange={update} maxLength={180} required /></label>
          <label>How can we help?<select name="topic" value={fields.topic} onChange={update}>{Object.entries(contactTopics).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><span className="contact-field-label">Order reference <small>(optional)</small></span><input name="orderReference" placeholder="e.g. AB123456" value={fields.orderReference} onChange={update} maxLength={80} /></label>
          <label className="contact-field-full">Your message<textarea name="message" rows={6} placeholder="Write your message here…" value={fields.message} onChange={update} minLength={10} maxLength={3000} required /></label>
          <label className="contact-trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <label className="checkout-tracking-consent contact-tracking-consent"><input type="checkbox" name="trackingConsent" value="yes" /><span>Allow Furniture. to use my name and email for advertising conversion measurement with Google and Meta.</span></label>
        <button className="pill green-pill" type="submit" disabled={pending}>{pending ? "Sending…" : "Send Message"}<Send aria-hidden="true" /></button>
      </fieldset>
      {state?.error && <p className="contact-form-error" role="alert">{state.error}</p>}
      {state?.success && <p className="contact-form-success" role="status">{state.success}</p>}
    </form>
  );
}

export default function ContactContent() {
  return (
    <main className="contact-page">
      <section className="contact-hero">
        <div className="container contact-hero-layout">
          <div>
            <nav className="contact-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight aria-hidden="true" /><span aria-current="page">Contact Us</span></nav>
            <p className="eyebrow">Contact Us</p>
            <h1>We're here<br />to <em>help.</em></h1>
            <p className="contact-hero-description">From choosing your next favourite piece to questions about an order, we’d love to hear from you.</p>
          </div>
          <Photo name="living" className="contact-hero-photo" alt="A thoughtfully furnished living room" priority />
        </div>
      </section>
      <section className="container contact-main">
        <aside className="contact-support" aria-labelledby="contact-support-title">
          <h2 id="contact-support-title">How can we help?</h2>
          <article><div className="contact-support-icon"><Headphones aria-hidden="true" /></div><div><h3>Product & customer support</h3><p>Ask about materials, finishes, availability or finding the right furniture for your space.</p></div></article>
          <article><div className="contact-support-icon"><PackageCheck aria-hidden="true" /></div><div><h3>Order & delivery</h3><p>Check your order history, delivery details, and current order status.</p><Link href="/account">Go to My Account <ArrowRight aria-hidden="true" /></Link></div></article>
          <article><div className="contact-support-icon"><CircleHelp aria-hidden="true" /></div><div><h3>Frequently asked questions</h3><p>Find answers to common questions about our furniture and shopping experience.</p><Link href="/#faq">Browse FAQs <ArrowRight aria-hidden="true" /></Link></div></article>
          <div className="contact-note"><Mail aria-hidden="true" /><p>Our team will respond to your inquiry at the email address you provide.</p></div>
        </aside>
        <ContactForm />
      </section>
    </main>
  );
}
