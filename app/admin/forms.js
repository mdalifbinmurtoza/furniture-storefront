"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Plus, Save, Trash2 } from "lucide-react";
import { orderStatuses } from "../order-status";
import { deleteProduct, saveProduct, setOrderStatus, signIn } from "./actions";

function ErrorMessage({ state }) {
  return state?.error ? <p className="admin-error" role="alert">{state.error}</p> : null;
}

export function LoginForm({ setup }) {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form className="admin-login-form" action={action}>
      <label>Password<input type="password" name="password" minLength={12} maxLength={128} autoComplete={setup ? "new-password" : "current-password"} required /></label>
      {setup && <label>Confirm password<input type="password" name="confirmPassword" minLength={12} maxLength={128} autoComplete="new-password" required /></label>}
      <ErrorMessage state={state} />
      <button className="admin-button admin-primary" disabled={pending}>{setup ? "Set Admin Password" : "Sign In"}</button>
    </form>
  );
}

const emptyVariant = () => ({ key: crypto.randomUUID(), id: "", label: "", color: "#b7a599", price: "", stock: "0", imageSrc: "" });

async function saveCatalogueProduct(state, form) {
  const photo = form.get("photo");
  if (photo?.type === "image/webp" && photo.size > 0 && photo.size <= 4_000_000) {
    try {
      // Meta accepts JPEG and PNG catalogue photos; convert a new WebP upload before saving.
      const bitmap = await createImageBitmap(photo);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (!jpeg || jpeg.size > 4_000_000) return { error: "Choose a smaller product photo for the catalogue." };
      form.set("photo", new File([jpeg], photo.name.replace(/\.webp$/i, "") + ".jpg", { type: "image/jpeg" }));
    } catch {
      return { error: "This WebP photo could not be converted. Choose a JPEG or PNG photo." };
    }
  }
  return saveProduct(state, form);
}

export function ProductForm({ entry }) {
  const product = entry?.product;
  const [state, action, pending] = useActionState(saveCatalogueProduct, null);
  const [fields, setFields] = useState({
    name: product?.name || "",
    type: product?.type || "Chair",
    description: product?.description || "",
    materials: product?.materials || "",
    care: product?.care || "",
    original: product?.original > product?.price ? product.original : "",
    imageSrc: product?.imageSrc || "",
  });
  const [groups, setGroups] = useState(product?.groups || ["latest"]);
  const [variants, setVariants] = useState(() => product?.variants.map((variant) => ({ ...variant, key: variant.id })) || [
    { key: "initial", id: "", label: "Standard", color: "#b7a599", price: "", stock: "0", imageSrc: "" },
  ]);

  function bind(field) {
    return { name: field, value: fields[field], onChange: (event) => setFields({ ...fields, [field]: event.target.value }) };
  }

  function bindVariant(variant, field, name = field) {
    return {
      name, value: variant[field],
      onChange: (event) => setVariants(variants.map((item) => item.key === variant.key ? { ...item, [field]: event.target.value } : item)),
    };
  }

  return (
    <>
      <form className="admin-editor" action={action}>
        <input type="hidden" name="id" value={product?.id || ""} />
        <input type="hidden" name="revision" value={entry?.revision || ""} />
        <section className="admin-card">
          <h2>Product Details</h2>
          <div className="admin-fields">
            <label>Product name<input {...bind("name")} maxLength={120} required /></label>
            <label>Category<input {...bind("type")} list="admin-categories" maxLength={60} required /></label>
            <datalist id="admin-categories"><option>Chair</option><option>Sofa</option><option>Lighting</option><option>Nightstand</option></datalist>
            <label className="admin-full">Description<textarea {...bind("description")} maxLength={4000} rows={4} required /></label>
            <label>Materials<input {...bind("materials")} maxLength={400} /></label>
            <label>Care instructions<input {...bind("care")} maxLength={400} /></label>
            <label>Regular price, USD<input {...bind("original")} type="number" min=".01" max="999999.99" step=".01" placeholder="Optional" /></label>
            <fieldset className="admin-collections">
              <legend>Collections</legend>
              {[["latest", "Latest"], ["best", "Best Sellers"], ["featured", "Featured"]].map(([value, label]) => (
                <label key={value}><input type="checkbox" name="groups" value={value} checked={groups.includes(value)}
                  onChange={() => setGroups(groups.includes(value) ? groups.filter((group) => group !== value) : [...groups, value])} />{label}</label>
              ))}
            </fieldset>
            <label>Main image URL<input {...bind("imageSrc")} maxLength={1000} placeholder="https://… or /images/…" /></label>
            <label>Upload main photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /><small>JPEG, PNG or WebP up to 4 MB</small></label>
          </div>
        </section>
        <section className="admin-card">
          <div className="admin-section-heading">
            <h2>Variations & Stock</h2>
            <button type="button" className="admin-button" disabled={variants.length >= 40} onClick={() => setVariants([...variants, emptyVariant()])}><Plus /> Add Variation</button>
          </div>
          <div className="admin-variants">
            {variants.map((variant, index) => (
              <fieldset key={variant.key}>
                <legend>{index === 0 ? "Default variation" : "Variation " + (index + 1)}</legend>
                <input type="hidden" name="variantId" value={variant.id} />
                <div className="admin-variant-fields">
                  <label>Variation name<input {...bindVariant(variant, "label")} maxLength={80} placeholder="e.g. Natural Oak" required /></label>
                  <label>Color<input {...bindVariant(variant, "color")} type="color" /></label>
                  <label>Price, USD<input {...bindVariant(variant, "price")} type="number" min=".01" max="999999.99" step=".01" required /></label>
                  <label>Stock<input {...bindVariant(variant, "stock")} type="number" min="0" max="1000000" step="1" required /></label>
                  <button type="button" className="admin-icon" title="Remove variation" aria-label={`Remove variation ${index + 1}`} disabled={variants.length === 1} onClick={() => setVariants(variants.filter((item) => item.key !== variant.key))}><Trash2 /></button>
                  <label className="admin-full">Variation image URL<input {...bindVariant(variant, "imageSrc", "variantImage")} maxLength={1000} placeholder="Optional · uses the main photo when blank" /></label>
                </div>
              </fieldset>
            ))}
          </div>
        </section>
        <ErrorMessage state={state} />
        <div className="admin-editor-actions">
          <button className="admin-button admin-primary" disabled={pending}><Save />{pending ? "Saving…" : "Save Product"}</button>
          <Link href="/admin" className="admin-button">Cancel</Link>
        </div>
      </form>
      {entry && <DeleteForm entry={entry} />}
    </>
  );
}

function DeleteForm({ entry }) {
  const [state, action, pending] = useActionState(deleteProduct, null);
  return (
    <details className="admin-delete admin-card">
      <summary>Delete product</summary>
      <p>Remove {entry.product.name} from the storefront? Existing orders keep their product details.</p>
      <form action={action}>
        <input type="hidden" name="id" value={entry.product.id} />
        <input type="hidden" name="revision" value={entry.revision} />
        <ErrorMessage state={state} />
        <button className="admin-button admin-danger" disabled={pending}><Trash2 /> Delete Product</button>
      </form>
    </details>
  );
}

export function StatusForm({ id, status }) {
  const [state, action, pending] = useActionState(setOrderStatus, null);
  if (status === "cancelled") return <p className="admin-status-note">This order has been cancelled.</p>;
  return (
    <form className="admin-status-form" action={action}>
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend>Change order status</legend>
        <div className="admin-status-options">
          {Object.entries(orderStatuses).map(([value, label]) => (
            <button type="submit" className={`admin-button ${value === "cancelled" ? "admin-danger" : ""}`}
              key={value} name="status" value={value} disabled={pending || status === value}
              aria-label={`Set status to ${label}`}>{label}</button>
          ))}
        </div>
      </fieldset>
      <ErrorMessage state={state} />
    </form>
  );
}
