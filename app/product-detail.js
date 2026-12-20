import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, MessageCircle, Minus, Plus, ShoppingBag } from "lucide-react";
import { cartKey } from "./cart";
import { money } from "./catalog";
import { relatedProducts } from "./product-details";
import { IconButton, Photo, Rating } from "./store-ui";
import { listItems, productItem, trackItems, trackWhatsAppClick } from "./ecommerce";
import { useEcommerceImpression } from "./ecommerce-impressions";

const whatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/[+\s()-]/g, "");
const hasWhatsappNumber = /^[1-9]\d{6,14}$/.test(whatsappNumber);

export default function ProductDetail({ motionRef, product, products, initialVariantId, cart, ready, onAdd, onBuy, renderProduct }) {
  const [selectedId, setSelectedId] = useState(initialVariantId || product.variants[0].id);
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState("");
  const lastViewed = useRef(null);
  const relatedTrack = useRef(null);
  const selected = product.variants.find(({ id }) => id === selectedId) || product.variants[0];
  const key = cartKey(product, selected);
  const related = relatedProducts(product, products);
  const relatedList = { item_list_id: "related_products", item_list_name: "Related Products" };
  useEcommerceImpression(relatedTrack, "view_item_list", { ...relatedList, items: listItems(related, relatedList) });
  useEffect(() => {
    if (lastViewed.current === key) return;
    if (trackItems("view_item", [productItem(product, selected)])) lastViewed.current = key;
  }, [key, product, selected]);
  const inCart = cart[key] || 0;
  const available = selected.stock - inCart;
  const message = `Hi, I’m interested in ${product.name} (${selected.label}) at ${money(selected.price)} each.`;
  const whatsappHref = `https://wa.me/${hasWhatsappNumber ? whatsappNumber : ""}?text=${encodeURIComponent(message)}`;

  function select(variant) {
    setSelectedId(variant.id);
    setQuantity(1);
    setStatus("");
  }

  function changeQuantity(amount) {
    setQuantity((current) => Math.min(selected.stock, Math.max(1, current + amount)));
    setStatus("");
  }

  return (
    <main className="detail-page" ref={motionRef}>
      <span className="motion-scroll-progress" data-motion-progress aria-hidden="true" />
      <div className="detail-breadcrumb">
        <nav className="container flex flex-wrap items-center" aria-label="Breadcrumb">
          <a href="/#home">Home</a><ChevronRight aria-hidden="true" />
          <a href="/#products">Shop</a><ChevronRight aria-hidden="true" />
          <span aria-current="page">{product.name}</span>
        </nav>
      </div>
      <div className="container">
        <section className="detail-overview" aria-labelledby="product-name">
          <figure className="detail-gallery">
            <div className="detail-photo">
              <Photo src={selected.imageSrc} alt={`${product.name} in ${selected.label}`} width={627} height={627} priority />
            </div>
            <figcaption>{selected.label} finish</figcaption>
          </figure>
          <div className="detail-summary">
            <p className="eyebrow">{product.type}</p>
            <h1 id="product-name" data-motion-title>{product.name}</h1>
            <a className="detail-rating" href="#reviews">{product.rating && <Rating value={product.rating} />} <span>Customer reviews</span></a>
            <p className="price detail-price" aria-live="polite">
              <strong>{money(selected.price)}</strong> {product.original > selected.price && <del>{money(product.original)}</del>}
            </p>
            <p className="detail-description">{product.description}</p>
            <fieldset className="detail-variants">
              <legend>{product.review ? "Demo finishes" : "Finishes"}</legend>
              {product.variants.map((variant) => (
                <label className="detail-option" key={variant.id}>
                  <input type="radio" name="product-finish" checked={variant.id === selected.id} onChange={() => select(variant)} />
                  <Photo src={variant.imageSrc} alt="" width={40} height={40} />
                  <span>{variant.label}<span className="detail-swatch" style={{ backgroundColor: variant.color }} aria-hidden="true" /></span>
                </label>
              ))}
            </fieldset>
            <p className={`detail-stock ${selected.stock ? "" : "detail-sold-out"}`} aria-live="polite">
              <span aria-hidden="true" />
              {selected.stock ? `In stock · ${selected.stock} available` : "Out of stock"}
            </p>
            <div className="detail-purchase">
              <div className="quantity-control" role="group" aria-label="Quantity">
                <IconButton icon={Minus} label="Decrease quantity" disabled={quantity <= 1} onClick={() => changeQuantity(-1)} />
                <output aria-label="Selected quantity">{quantity}</output>
                <IconButton icon={Plus} label="Increase quantity" disabled={quantity >= selected.stock} onClick={() => changeQuantity(1)} />
              </div>
              <button className="pill green-pill" type="button" disabled={!ready || quantity > available} onClick={() => {
                onAdd(key, quantity);
                setStatus(`${quantity} added to cart.`);
              }}><ShoppingBag aria-hidden="true" /> Add to Cart</button>
              <button className="pill yellow-pill" type="button" disabled={!ready || quantity > selected.stock} onClick={() => {
                if (!onBuy(key, quantity)) setStatus("Checkout could not start. Please enable session storage and try again.");
              }}>Buy Now <ArrowRight aria-hidden="true" /></button>
            </div>
            {selected.stock > 0 && quantity > available && <p className="detail-cart-note">{inCart} already in your cart. You can add {available} more.</p>}
            <p className="detail-status" role="status">{status}</p>
            <a className="pill detail-whatsapp" href={whatsappHref} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsAppClick(product, selected, quantity)}><MessageCircle aria-hidden="true" /> Chat on WhatsApp</a>
            {!hasWhatsappNumber && <p className="detail-whatsapp-note">Choose a contact in WhatsApp to share your inquiry.</p>}
          </div>
        </section>
        <div className="detail-information">
          <section aria-labelledby="details-heading">
            <h2 id="details-heading" data-motion-reveal>Product Details</h2>
            <dl>
              <div><dt>Category</dt><dd>{product.type}</dd></div>
              <div><dt>Materials</dt><dd>{product.materials}</dd></div>
              <div><dt>Care</dt><dd>{product.care}</dd></div>
            </dl>
          </section>
          <section id="reviews" aria-labelledby="reviews-heading">
            <h2 id="reviews-heading" data-motion-reveal>Customer Reviews</h2>
            <div className="detail-review">
              {product.review ? <>
                <div className="flex flex-wrap items-center justify-between gap-2"><Rating value={product.rating} full /><span>Sample review</span></div>
                <p>{product.review}</p>
              </> : <p>No reviews yet.</p>}
            </div>
          </section>
        </div>
        <section className="detail-related" aria-labelledby="related-heading">
          <div className="section-split">
            <h2 id="related-heading" data-motion-reveal>Related <em>Products</em></h2>
            <a className="text-link inline-flex items-center" href="/#products">View all products <ArrowRight aria-hidden="true" /></a>
          </div>
          <div className="detail-related-grid" ref={relatedTrack}>{related.map((item, index) => renderProduct(item, relatedList, index))}</div>
        </section>
      </div>
    </main>
  );
}
