"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Banknote, Check, CreditCard, ShoppingBag, Truck } from "lucide-react";
import { customerAuthHref } from "../account/return-to";
import { catalogLines } from "../cart";
import { money } from "../catalog";
import { Photo } from "../store-ui";
import { summaryItems, trackCheckoutStart, trackItems, trackPurchase } from "../ecommerce";
import { customerTrackingData, splitCustomerName } from "../customer-tracking";
import { deliveryFields, isPaymentMethod, normalizeDelivery, orderPricing, paymentMethods } from "./order";
import { checkoutHref, completeCheckout, readCheckoutCart, readDraft, readReceipt, saveDraft } from "./session";

const shopHref = "/#products";

function CheckoutShell({ step, title, children }) {
  return (
    <>
      <header className="checkout-header">
        <div className="container flex items-center justify-between">
          <Link className="brand inline-flex items-center" href="/"><span>F</span>Furniture<b>.</b></Link>
          <Link className="text-link inline-flex items-center" href={shopHref}><ArrowLeft aria-hidden="true" /> Continue Shopping</Link>
        </div>
      </header>
      <main className="container checkout-main">
        <ol className="checkout-steps flex flex-wrap items-center" aria-label="Checkout progress">
          {["Delivery", "Payment", "Confirmation"].map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <span>{index < step ? <Check aria-hidden="true" /> : index + 1}</span>{label}
            </li>
          ))}
        </ol>
        <h1>{title}</h1>
        {children}
      </main>
    </>
  );
}

function Summary({ summary }) {
  return (
    <aside className="checkout-card checkout-summary" aria-labelledby="summary-title">
      <h2 id="summary-title">Order Summary</h2>
      <ul className="checkout-items">
        {summary.items.map((item) => (
          <li key={item.key}>
            <Photo src={item.imageSrc || (item.image && `/images/${item.image}.jpg`)} alt="" width={627} height={627} />
            <div><h3>{item.name}</h3><p>{item.variant} · Qty {item.quantity}</p></div>
            <strong>{money(item.total)}</strong>
          </li>
        ))}
      </ul>
      <dl className="checkout-totals">
        <div><dt>Subtotal</dt><dd>{money(summary.subtotal)}</dd></div>
        <div><dt>Standard delivery</dt><dd>{summary.shipping > 0 ? money(summary.shipping) : "Free"}</dd></div>
        <div className="checkout-total"><dt>Total <small>USD</small></dt><dd>{money(summary.total)}</dd></div>
      </dl>
    </aside>
  );
}

function EmptyCheckout({ message }) {
  return (
    <div className="checkout-card checkout-empty">
      <ShoppingBag aria-hidden="true" />
      <p>{message}</p>
      <Link className="pill green-pill" href={shopHref}>Shop Products <ArrowRight aria-hidden="true" /></Link>
    </div>
  );
}

export function DeliveryCheckout({ mode, products, customer }) {
  const router = useRouter();
  const lines = useMemo(() => catalogLines(products), [products]);
  const [state, setState] = useState(null);
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState("");
  const customerId = customer?.id ?? null;

  useEffect(() => {
    const items = readCheckoutCart(mode, lines);
    const previous = readDraft();
    const draft = previous?.mode === mode && (previous.customerId ?? null) === customerId ? previous : null;
    if (isPaymentMethod(draft?.paymentMethod)) setMethod(draft.paymentMethod);
    setState({ items, draft });
    if (Object.keys(items).length) trackCheckoutStart(mode, orderPricing(items, lines));
  }, [mode, lines, customerId]);

  function continueToPayment(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const customerName = { firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    const delivery = normalizeDelivery({ ...form, name: [customerName.firstName, customerName.lastName].filter(Boolean).join(" ") });
    if (!delivery) {
      setError("Check your delivery details. Enter a valid email address and phone number.");
      return;
    }

    const details = { mode, items: state.items, delivery, paymentMethod: method, customerId };
    const previous = state.draft;
    const sameOrder = previous && JSON.stringify({ ...previous, id: undefined, customerName: undefined, trackingConsent: undefined }) === JSON.stringify(details);
    try {
      saveDraft({ ...details, customerName, trackingConsent: form.trackingConsent === "yes", id: sameOrder ? previous.id : crypto.randomUUID() });
      trackItems("add_shipping_info", summaryItems(orderPricing(state.items, lines)), { shipping_tier: "Standard delivery" });
      router.push("/checkout/payment");
    } catch {
      setError("Your browser could not save the checkout details. Please enable session storage and try again.");
    }
  }

  const summary = state && orderPricing(state.items, lines);
  const savedName = state?.draft?.customerName || splitCustomerName(state?.draft?.delivery?.name || customer?.name);
  return (
    <CheckoutShell step={0} title="Checkout">
      {!summary ? <p role="status">Loading checkout…</p> : !summary.items.length ? (
        <EmptyCheckout message={mode === "buy-now" ? "Choose a product to start checkout." : "Your cart is empty."} />
      ) : (
        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={continueToPayment}>
            {!customer && <p className="checkout-account-note">
              <Link href={customerAuthHref("/account/login", checkoutHref(mode))}>Sign in</Link> or{" "}
              <Link href={customerAuthHref("/account/register", checkoutHref(mode))}>create an account</Link> to track this order.
            </p>}
            <section className="checkout-card" aria-labelledby="delivery-title">
              <h2 id="delivery-title"><Truck aria-hidden="true" /> Delivery Details</h2>
              <div className="checkout-fields">
                <label>First name<input name="firstName" autoComplete="given-name" maxLength={100} defaultValue={savedName.firstName} required /></label>
                <label>Last name<input name="lastName" autoComplete="family-name" maxLength={100} defaultValue={savedName.lastName} /></label>
                {deliveryFields.filter(({ name }) => name !== "name").map(({ name, label, type = "text", autoComplete, maxLength, wide }) => (
                  <label className={wide ? "checkout-field-wide" : ""} key={name}>
                    {label}
                    <input name={name} type={type} autoComplete={autoComplete} maxLength={maxLength} defaultValue={state.draft?.delivery?.[name] || customer?.[name] || ""} required />
                  </label>
                ))}
              </div>
            </section>
            <fieldset className="checkout-card checkout-methods" aria-labelledby="method-title">
              <h2 id="method-title"><CreditCard aria-hidden="true" /> Payment Options</h2>
              {paymentMethods.map(({ id, name, description }) => (
                <label className="checkout-method" key={id}>
                  <input type="radio" name="method" value={id} checked={method === id} onChange={() => setMethod(id)} />
                  <span><strong>{name}</strong><small>{description}</small></span>
                </label>
              ))}
            </fieldset>
            <label className="checkout-card checkout-tracking-consent"><input type="checkbox" name="trackingConsent" value="yes" defaultChecked={state.draft?.trackingConsent === true} /><span>Allow Furniture. to use my contact and shipping information for advertising conversion measurement with Google and Meta.</span></label>
            {error && <p className="checkout-error" role="alert">{error}</p>}
            <button className="pill green-pill checkout-primary" type="submit">Continue to Payment <ArrowRight aria-hidden="true" /></button>
          </form>
          <Summary summary={summary} />
        </div>
      )}
    </CheckoutShell>
  );
}

export function PaymentCheckout({ products, customerId }) {
  const router = useRouter();
  const [draft, setDraft] = useState(undefined);
  const [confirmed, setConfirmed] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    setDraft(readDraft());
  }, []);

  async function placeOrder(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      trackItems("add_payment_info", summaryItems(summary), { payment_type: method.name });
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: draft.id, items: draft.items, delivery: draft.delivery, paymentMethod: draft.paymentMethod, expectedTotal: summary.total, customerId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Your order could not be saved. Please try again.");
        return;
      }

      let customerData = {};
      try {
        customerData = await customerTrackingData(draft.delivery, draft.customerName || splitCustomerName(draft.delivery.name), draft.trackingConsent === true);
      } catch { /* Order confirmation must not depend on tracking. */ }
      trackPurchase(data, customerData);

      try {
        completeCheckout(draft, data);
        router.replace("/checkout/confirmation");
      } catch {
        setConfirmed(data);
      }
    } catch {
      setError("The order could not be confirmed. Check your connection and try again.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  const summary = draft && orderPricing(draft.items, catalogLines(products));
  const method = paymentMethods.find(({ id }) => id === draft?.paymentMethod);
  if (confirmed) return <Receipt receipt={confirmed} customerId={customerId} />;

  return (
    <CheckoutShell step={1} title="Payment">
      {draft === undefined ? <p role="status">Loading payment…</p> : !summary?.items.length || !method || (draft.customerId ?? null) !== customerId || !normalizeDelivery(draft.delivery) ? (
        <div className="checkout-card checkout-empty">
          <p>Enter your delivery details to continue to payment.</p>
          <Link className="pill green-pill" href={checkoutHref(draft?.mode)}>Back to Checkout <ArrowRight aria-hidden="true" /></Link>
        </div>
      ) : (
        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={placeOrder}>
            <section className="checkout-card" aria-labelledby="delivery-review">
              <div className="checkout-card-heading">
                <h2 id="delivery-review"><Truck aria-hidden="true" /> Deliver To</h2>
                <Link className="text-link underlined" href={checkoutHref(draft.mode)}>Edit delivery</Link>
              </div>
              <address className="checkout-address">
                <strong>{draft.delivery.name}</strong><br />
                {draft.delivery.address}<br />
                {draft.delivery.city} {draft.delivery.postalCode}, {draft.delivery.country}<br />
                {draft.delivery.phone} · {draft.delivery.email}
              </address>
            </section>
            <section className="checkout-card" aria-labelledby="payment-review">
              <div className="checkout-card-heading">
                <h2 id="payment-review">{method.id === "cash" ? <Banknote aria-hidden="true" /> : <CreditCard aria-hidden="true" />}{method.name}</h2>
                <Link className="text-link underlined" href={checkoutHref(draft.mode)}>Change method</Link>
              </div>
              <p className="checkout-payment-description">{method.description}</p>
            </section>
            {error && <p className="checkout-error" role="alert">{error}</p>}
            <button className="pill green-pill checkout-primary" type="submit" disabled={pending}>
              {pending ? "Submitting…" : method.id === "cash" ? `Place Order · ${money(summary.total)}` : `Simulate Payment · ${money(summary.total)}`}
              <ArrowRight aria-hidden="true" />
            </button>
          </form>
          <Summary summary={summary} />
        </div>
      )}
    </CheckoutShell>
  );
}

function Receipt({ receipt, customerId }) {
  return (
    <CheckoutShell step={2} title={receipt.paymentMethod === "cash" ? "Order Confirmed" : "Payment Demo Complete"}>
      <div className="checkout-layout">
        <section className="checkout-card checkout-receipt">
          <span className="receipt-check"><Check aria-hidden="true" /></span>
          <h2>{receipt.paymentMethod === "cash" ? "Thank you for your order" : "Demo order recorded"}</h2>
          <p>Order reference <strong>{receipt.id}</strong></p>
          <p>Payment status <strong>{receipt.paymentStatus}</strong></p>
          {customerId && <Link className="text-link" href={`/account/orders/${receipt.id}`}>View Order Status</Link>}
          <Link className="pill green-pill" href={shopHref}>Continue Shopping <ArrowRight aria-hidden="true" /></Link>
        </section>
        <Summary summary={receipt.summary} />
      </div>
    </CheckoutShell>
  );
}

export function OrderConfirmation({ customerId }) {
  const [receipt, setReceipt] = useState(undefined);
  useEffect(() => setReceipt(readReceipt(customerId)), [customerId]);
  if (receipt) return <Receipt receipt={receipt} customerId={customerId} />;
  return (
    <CheckoutShell step={2} title="Order Confirmation">
      {receipt === undefined ? <p role="status">Loading confirmation…</p> : <EmptyCheckout message="No recent order was found in this browser session." />}
    </CheckoutShell>
  );
}
