"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Armchair, ArrowLeft, ArrowRight, ArrowUpRight, Box, ChevronDown, Expand, Facebook,
  Headphones, Heart, Instagram, Mail, Menu, Minus, Plus, Search, ShoppingBag,
  ShoppingCart, Trash2, UserRound, Wallet, X, Youtube,
} from "lucide-react";
import {
  articles, categories, faqs, money, placeholder, review, rooms, tabs, testimonials,
} from "./catalog";
import { cartEntries, cartKey, catalogLines, normalizeCart, readShopStorage, setCartQuantity, storageKey } from "./cart";
import { checkoutHref, startQuickBuy } from "./checkout/session";
import ProductDetail from "./product-detail";
import { productHref } from "./product-details";
import { IconButton, Photo, Rating } from "./store-ui";
import { useStorefrontMotion } from "./storefront-motion";

const saleSeconds = 4 * 86400 + 14 * 3600 + 48 * 60 + 18;
const chairSeconds = 5 * 86400 + 12 * 3600 + 30 * 60 + 25;
const footerLinks = [
  ["Company", ["About Us", "#about"], ["Blog", "#blog"], ["Contact Us", "#contact"], ["Career", "#contact"]],
  ["Customer Services", ["My Account", "/account"], ["Track Your Order", "/account"], ["Return", "#faq"], ["FAQ", "#faq"]],
  ["Our Information", ["Privacy", "privacy"], ["User Terms & Condition", "terms"], ["Return Policy", "#faq"]],
];
const services = [
  [Box, "Free Shipping", "Free shipping for order above $180"],
  [Wallet, "Flexible Payment", "Multiple secure payment options"],
  [Headphones, "24×7 Support", "We support online all days."],
];

function Brand({ home = "" }) {
  return <a className="brand inline-flex items-center" href={home + "#home"}><span>F</span>Furniture<b>.</b></a>;
}

function Socials({ home = "" }) {
  return (
    <div className="social-icons flex items-center">
      <a href={home + "#social"} aria-label="Facebook gallery"><Facebook /></a>
      <a href={home + "#social"} aria-label="Pinterest gallery"><span>p</span></a>
      <a href={home + "#social"} aria-label="X gallery"><span>𝕏</span></a>
      <a href={home + "#social"} aria-label="Instagram gallery"><Instagram /></a>
      <a href={home + "#social"} aria-label="YouTube gallery"><Youtube /></a>
    </div>
  );
}

function ShopButton({ onClick, children = "Shop Now", href }) {
  const content = <>{children}<ArrowRight aria-hidden="true" /></>;
  return href
    ? <a className="pill green-pill" href={href} onClick={onClick}>{content}</a>
    : <button type="button" className="pill green-pill" onClick={onClick}>{content}</button>;
}

function SectionHeading({ label, children }) {
  return <><p className="eyebrow">{label}</p><h2 className="store-section-title" data-motion-reveal>{children}</h2></>;
}

function Countdown({ seconds, compact = false }) {
  const units = [
    [Math.floor(seconds / 86400), "Days"],
    [Math.floor(seconds / 3600) % 24, "Hours"],
    [Math.floor(seconds / 60) % 60, compact ? "Mins" : "Minutes"],
    [seconds % 60, compact ? "Sec" : "Seconds"],
  ];
  return (
    <div className={`countdown ${compact ? "countdown-compact" : ""}`} aria-label="Offer time remaining">
      {units.map(([value, unit]) => <span key={unit}><strong>{String(value).padStart(2, "0")}</strong><small>{unit}</small></span>)}
    </div>
  );
}

function Price({ product }) {
  return <p className="price">{money(product.price)} {product.original > product.price && <del>{money(product.original)}</del>}</p>;
}

function ProductCard({ product, saved, onSave, onAdd, seconds, deal = false }) {
  const href = productHref(product.id);
  const image = product.imageSrc || product.variants[0].imageSrc;
  const timed = product.timed && !deal;
  return (
    <article className={`product-card ${deal ? "deal-card" : ""}`}>
      <div className={`product-media ${timed ? "product-media-timed" : ""}`}>
        <Link href={href} className="product-photo" aria-label={`View ${product.name}`}>
          <Photo src={image} alt={product.name} width={627} height={627} />
        </Link>
        {product.original > product.price && <span className="discount">{Math.round((1 - product.price / product.original) * 100)}% off</span>}
        <div className="product-actions flex flex-col">
          <IconButton icon={Heart} label={`${saved ? "Remove" : "Save"} ${product.name} ${saved ? "from" : "to"} wishlist`} onClick={onSave} pressed={saved} />
          <Link href={href} className="icon-button" aria-label={`Details for ${product.name}`}><Expand aria-hidden="true" /></Link>
          <IconButton icon={ShoppingBag} label={`Add ${product.name} to cart`} onClick={onAdd} disabled={!product.variants[0].stock} />
        </div>
        {timed && <Countdown seconds={seconds} compact />}
      </div>
      <div className="product-copy">
        <div className="product-meta flex items-center justify-between"><span>{product.type}</span>{!deal && product.rating && <Rating value={product.rating} />}</div>
        <h3><Link href={href}>{product.name}</Link></h3>
        <Price product={product} />
        {deal && <><Rating value={product.rating} /><p className="deal-description">{placeholder}</p><Link className="text-link inline-flex items-center" href={href}>Shop Now <ArrowRight /></Link></>}
      </div>
    </article>
  );
}

function Overlay({ panel, close, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    if (panel && !element.open) element.showModal();
    if (!panel && element.open) element.close();
  }, [panel]);

  return (
    <dialog
      ref={dialog}
      className={`overlay ${panel?.type === "cart" ? "drawer" : ""}`}
      aria-labelledby="panel-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <div className="overlay-content">
        <div className="overlay-header flex items-center justify-between">
          <h2 id="panel-title">{panel?.title}</h2>
          <IconButton icon={X} label="Close panel" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

export default function Storefront({ detail, products }) {
  const router = useRouter();
  const lines = useMemo(() => catalogLines(products), [products]);
  const [tab, setTab] = useState("latest");
  const [category, setCategory] = useState("");
  const [room, setRoom] = useState(0);
  const [panel, setPanel] = useState(null);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState({});
  const [saved, setSaved] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [faq, setFaq] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [newsletter, setNewsletter] = useState("");
  const roomTrack = useRef(null);
  const productTrack = useRef(null);
  const motionScope = useRef(null);
  useStorefrontMotion(motionScope, detail?.id);

  useEffect(() => {
    function loadCart() {
      const data = readShopStorage();
      setCart(normalizeCart(data.cart, lines));
      setSaved(Array.isArray(data.saved) ? products.filter(({ id }) => data.saved.includes(id)).map(({ id }) => id) : []);
    }
    function updateCart(event) {
      if (event.key === storageKey || event.key === null) loadCart();
    }
    function resumeCart(event) {
      if (event.persisted) loadCart();
    }
    loadCart();
    setLoaded(true);
    window.addEventListener("storage", updateCart);
    window.addEventListener("pageshow", resumeCart);

    const start = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", updateCart);
      window.removeEventListener("pageshow", resumeCart);
    };
  }, [lines, products]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...readShopStorage(), cart, saved }));
    } catch {
      // The cart remains usable for the current visit if storage is unavailable.
    }
  }, [cart, loaded, saved]);

  const cartProducts = cartEntries(normalizeCart(cart, lines), lines);
  const count = cartProducts.reduce((sum, { quantity }) => sum + quantity, 0);
  const total = cartProducts.reduce((sum, { variant, quantity }) => sum + quantity * variant.price, 0);
  const visibleProducts = products.filter((item) => (tab === "all" || item.groups.includes(tab)) && (!category || item.type === category));
  const searchResults = products.filter((item) => `${item.name} ${item.type}`.toLowerCase().includes(query.trim().toLowerCase()));
  const home = detail ? "/" : "";

  function open(type, title, item) {
    setPanel({ type, title, item });
  }

  function changeQuantity(key, amount) {
    setCart((current) => setCartQuantity(current, key, (current[key] || 0) + amount, lines));
  }

  function add(product) {
    changeQuantity(cartKey(product), 1);
    open("cart", "Shopping Cart");
  }

  function buy(key, quantity) {
    if (!startQuickBuy(key, quantity, lines)) return false;
    router.push(checkoutHref("buy-now"));
    return true;
  }

  function browse(type = "") {
    setTab("all");
    setCategory(type);
    productTrack.current?.scrollTo({ left: 0 });
  }

  function moveRoom(direction) {
    const next = (room + direction + rooms.length) % rooms.length;
    const element = roomTrack.current;
    element.scrollTo({ left: element.children[next].offsetLeft - element.children[0].offsetLeft, behavior: "smooth" });
    setRoom(next);
  }

  function renderProduct(product, deal = false) {
    return <ProductCard key={product.id} product={product} deal={deal} saved={saved.includes(product.id)} seconds={Math.max(0, chairSeconds - elapsed)}
      onSave={() => setSaved((current) => current.includes(product.id) ? current.filter((id) => id !== product.id) : [...current, product.id])}
      onAdd={() => add(product)} />;
  }

  return (
    <>
      <header id="home">
        <div className="promo-bar">
          <div className="container promo-inner">
            <a className="phone" href="tel:+123456789">Call Us : +123-456-789</a>
            <p>Sign up and GET 25% OFF for your first order. <a href={home + "#newsletter"}>Sign up now</a></p>
            <Socials home={home} />
          </div>
        </div>
        <div className="container nav-row flex items-center justify-between">
          <Brand home={home} />
          <nav className="main-nav flex items-center" aria-label="Main navigation">
            <a href={home + "#home"}>Home</a><a href={home + "#products"} onClick={() => browse()}>Shop</a><a href={home + "#categories"}>Categories</a>
            <a href={home + "#about"}>About Us</a><a href="#contact">Contact Us</a><a href={home + "#blog"}>Blog</a>
          </nav>
          <div className="nav-actions flex items-center">
            <IconButton icon={Search} label="Search products" onClick={() => { setQuery(""); open("search", "Search Products"); }} />
            <IconButton icon={Heart} label="Wishlist" onClick={() => open("wishlist", "Your Wishlist")} />
            <IconButton icon={ShoppingCart} label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} onClick={() => open("cart", "Shopping Cart")}>
              {count > 0 && <span className="cart-count">{count}</span>}
            </IconButton>
            <Link className="icon-button account-button" href="/account" aria-label="My Account" title="My Account"><UserRound aria-hidden="true" /></Link>
            <span className="menu-button"><IconButton icon={Menu} label="Open menu" onClick={() => open("menu", "Menu")} /></span>
          </div>
        </div>
      </header>

      {detail ? (
        <ProductDetail key={detail.id} motionRef={motionScope} product={detail} products={products} cart={cart} ready={loaded} onAdd={changeQuantity} onBuy={buy} renderProduct={renderProduct} />
      ) : <main ref={motionScope}>
        <span className="motion-scroll-progress" data-motion-progress aria-hidden="true" />
        <section className="hero bg-surface">
          <div className="container hero-layout">
            <div className="hero-copy">
              <p className="hero-badge"><span aria-hidden="true"><Armchair /></span> The Best Online Furniture Store</p>
              <h1>
                <span className="hero-title-line" data-motion-title>Explore Our <em>Modern</em></span>{" "}
                <span className="hero-title-line" data-motion-title><em>Furniture Collection</em></span>
              </h1>
              <p className="hero-description">{placeholder}</p>
              <div className="hero-buttons flex items-center">
                <ShopButton href="#products" onClick={() => browse()} />
                <a className="underlined" href="#products" onClick={() => browse()}>View All Products</a>
              </div>
              <div className="hero-rating flex items-center">
                <Photo name="avatars" alt="" priority />
                <a href="#about" className="rating-plus" aria-label="Read customer reviews"><Plus /></a>
                <p><strong>4.9 Ratings+</strong><small>Trusted by 50k+ Customers</small></p>
              </div>
            </div>
            <div className="room-carousel">
              <div className="room-track" ref={roomTrack}>
                {rooms.map((item) => (
                  <article className="room-card" key={item.name}>
                    <div className="room-media">
                      <Photo name={item.image} alt={item.name + " furniture"} priority />
                      {item.image === "living" && <div className="room-markers" aria-hidden="true"><span /><span /><span>$1,500</span></div>}
                    </div>
                    <div className="room-copy flex items-center justify-between">
                      <div><h2>{item.name}</h2><p>{item.count} Items</p></div>
                      <a className="round-button green-pill" href="#products" onClick={() => browse(item.type)} aria-label={`Shop ${item.name}`}><ArrowUpRight /></a>
                    </div>
                  </article>
                ))}
              </div>
              <div className="room-controls flex items-center">
                <button type="button" className="round-button green-pill" onClick={() => moveRoom(-1)} aria-label="Previous room"><ArrowLeft /></button>
                <button type="button" className="round-button yellow-pill" onClick={() => moveRoom(1)} aria-label="Next room"><ArrowRight /></button>
              </div>
            </div>
          </div>
        </section>

        <section id="categories" className="container">
          <div className="services grid grid-cols-3">
            {services.map(([Icon, title, description]) => <div className="service flex items-center" key={title}><span><Icon /></span><div><h2>{title}</h2><p>{description}</p></div></div>)}
          </div>
          <div className="category-grid grid grid-cols-2" data-motion-reveal>
            {categories.map((item) => (
              <article className={`category-card category-${item.image}`} key={item.title}>
                <Photo name={item.image} alt="" priority />
                <div className="category-copy">
                  <p className="item-count"><strong>{item.count}</strong> Items</p>
                  <h2><a href="#products" onClick={() => browse(item.type)}>{item.title}</a></h2>
                  {item.intro && <p>{item.intro}</p>}
                  <ul>{item.names.map((name) => <li key={name}><a href="#products" onClick={() => browse(item.type)}>{name}</a></li>)}</ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="products" className="section products-section">
          <div className="container text-center">
            <SectionHeading label="Our Products">Our <em>Products Collections</em></SectionHeading>
            <div className="filters flex flex-wrap justify-center" aria-label="Product collections">
              {tabs.map(({ label, value }) => <button type="button" className={`pill ${tab === value ? "green-pill" : "filter-pill"}`} key={value}
                aria-pressed={tab === value} onClick={() => { setCategory(""); setTab(value); productTrack.current?.scrollTo({ left: 0 }); }}>{label}</button>)}
              {category && <button type="button" className="pill filter-pill" onClick={() => browse()}>{category} <X /></button>}
            </div>
          </div>
          <div className="bleed-track product-track" ref={productTrack} role="region" aria-label="Products" tabIndex={0}>
            {visibleProducts.map((product) => renderProduct(product))}
          </div>
        </section>

        <section className="container flash-grid">
          <div className="flash-copy bg-surface text-center">
            <h2 className="store-section-title" data-motion-reveal>Flash <em>Sale!</em></h2>
            <p>Get 25% off - Limited Time Offer!</p>
            <Countdown seconds={Math.max(0, saleSeconds - elapsed)} />
            <ShopButton href="#products" onClick={() => browse()} />
          </div>
          <div className="flash-photo"><Photo name="flash-dining" alt="Wood dining set in a sunlit kitchen" /></div>
          <div className="flash-photo"><Photo name="flash-sofa" alt="Neutral sofa beside a sunny window" /></div>
        </section>

        <section className="section deals-section">
          <div className="container section-split">
            <div><SectionHeading label="Today Deals"><em>Deals</em> of the Day</SectionHeading></div>
            <p>{review.split(", eaque")[0]},</p>
          </div>
          <div className="bleed-track deal-track" role="region" aria-label="Deals of the day" tabIndex={0}>
            {["recliner-wood", "recliner-steel", "wooden-sofa"].flatMap((id) => {
              const product = products.find((item) => item.id === id);
              return product ? [renderProduct(product, true)] : [];
            })}
          </div>
          <div className="container ad-grid grid grid-cols-2">
            {[["gaming", "Flat 20% Discount", "Latest Gaming Chairs"], ["wood-chair", "Flat 15% Discount", "Wood Chair Collection"]].map(([image, discount, title]) => (
              <article className={`ad-card ad-${image}`} key={image}>
                <Photo name={image} alt="" />
                <div><p>{discount}</p><h2>{title}</h2><p className="ad-description">{placeholder.slice(0, 65)}</p><ShopButton href="#products" onClick={() => browse("Chair")} /></div>
              </article>
            ))}
          </div>
        </section>

        <section id="about" className="section bg-surface">
          <div className="container">
            <div className="text-center"><SectionHeading label="Testimonial">What <em>Our Clients Say</em></SectionHeading></div>
            <div className="testimonial-grid grid grid-cols-2">
              {testimonials.map((person) => <article className="testimonial" key={person.name}>
                <div className="testimonial-head flex items-center">
                  <div className="portrait"><Photo name={person.image} alt="" /></div>
                  <div><h3>{person.name}</h3><p>{person.role}</p><Rating full value="5.0" /></div>
                  <span className="quote" aria-hidden="true">“</span>
                </div>
                <p className="testimonial-copy">{review}</p>
              </article>)}
            </div>
            <div className="page-indicators" aria-hidden="true"><span /><span /><span /><span /><span /></div>
          </div>
        </section>

        <section id="blog" className="section container">
          <div className="section-split">
            <div><SectionHeading label="News & Blogs">Our Latest<br /><em>News & Blogs</em></SectionHeading></div>
            <button type="button" className="pill green-pill" onClick={() => open("blog", "Latest News & Blogs")}>View All Blogs</button>
          </div>
          <div className="blog-grid grid grid-cols-3">
            {articles.map((article) => <article className="blog-card" key={article.title}>
              <button className="blog-image" type="button" aria-label={article.title} onClick={() => open("article", article.title, article)}>
                <Photo name={article.image} alt="" /><span>{article.date}</span>
              </button>
              <h3>{article.title}</h3><p>{placeholder.slice(0, 76)}</p>
              <button className="text-link underlined" type="button" onClick={() => open("article", article.title, article)}>Read More</button>
            </article>)}
          </div>
        </section>

        <section id="social" className="section bg-surface">
          <div className="container text-center"><SectionHeading label="Follow Us">Follow Us On <em>Instagram</em></SectionHeading></div>
          <div className="social-grid">
            {["social-1", "social-2", "social-3", "social-4", "social-5"].map((item, index) => (
              <button type="button" key={item} onClick={() => open("gallery", "Furniture Inspiration", item)} aria-label={`View interior inspiration ${index + 1}`} className={item === "social-2" ? "social-feature" : undefined}>
                <Photo name={item} alt="" />
                {item === "social-2" && <span className="social-feature-overlay" aria-hidden="true"><Instagram /></span>}
              </button>
            ))}
          </div>
        </section>

        <section id="faq" className="section container">
          <div className="text-center"><SectionHeading label="Faqs">Question? <em>Look here.</em></SectionHeading></div>
          <div className="faqs">
            {faqs.map(([question, answer], index) => (
              <article className={faq === index ? "faq-open" : ""} key={question}>
                <h3><button type="button" aria-expanded={faq === index} aria-controls={`answer-${index}`} onClick={() => setFaq(faq === index ? -1 : index)}>
                  {question}{faq === index ? <Minus /> : <Plus />}
                </button></h3>
                <p id={`answer-${index}`} hidden={faq !== index}>{answer}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="newsletter" className="section bg-surface text-center">
          <div className="container">
            <SectionHeading label="Our Newsletter">Subscribe to Our Newsletter to Get<br /><em>Updates to Our Latest Collection</em></SectionHeading>
            <p className="newsletter-copy">Get 25% off on your first order just by subscribing to our newsletter</p>
            <form className="newsletter-form" onSubmit={(event) => {
              event.preventDefault();
              setNewsletter("Newsletter sign-up will be available soon.");
            }}>
              <label><span><Mail /></span><input type="email" aria-label="Email address" placeholder="Enter Email Address" required /></label>
              <button className="pill yellow-pill" type="submit">Subscribe</button>
            </form>
            {newsletter && <p className="newsletter-status" role="status">{newsletter}</p>}
          </div>
        </section>
      </main>}

      <footer id="contact">
        <div className="footer-main">
          <div className="container footer-grid">
            <div><Brand home={home} /><p>{placeholder}</p><Socials home={home} /></div>
            {footerLinks.map(([heading, ...links]) => <div key={heading}>
              <h2>{heading}</h2>
              {links.map(([label, href]) => href.startsWith("/") ? <Link key={label} href={href}>{label}</Link> :
                href.startsWith("#") ? <a key={label} href={(href === "#contact" ? "" : home) + href}>{label}</a> :
                <button type="button" key={label} onClick={() => open(href, label)}>{label}</button>)}
            </div>)}
            <div><h2>Contact Info</h2><a href="tel:+123456789">+123-456-789</a><a href="mailto:info@example.com">info@example.com</a><p>8502 Preston Rd.<br />Inglewood, Maine 98380</p></div>
          </div>
        </div>
        <div className="footer-bottom"><div className="container flex items-center justify-between"><p>Copyright © 2024 Furniture. All Rights Reserved.</p><p>English <ChevronDown /> &nbsp; | &nbsp; USD <ChevronDown /></p></div></div>
      </footer>

      <Overlay panel={panel} close={() => setPanel(null)}>
        {panel?.type === "cart" && <>
          {count === 0 ? <div className="cart-empty"><ShoppingBag /><p>Your cart is empty.</p><ShopButton onClick={() => setPanel(null)}>Continue Shopping</ShopButton></div> :
            <>
              <div className="cart-items">
                {cartProducts.map(({ key, product, variant, quantity }) => <article className="cart-item" key={key}>
                  <Photo src={variant.imageSrc} alt={`${product.name} in ${variant.label}`} width={627} height={627} />
                  <div className="cart-item-info"><h3><Link href={productHref(product.id)} onClick={() => setPanel(null)}>{product.name}</Link></h3><p>{variant.label} · {money(variant.price)}</p>
                    <div className="quantity-control">
                      <IconButton icon={Minus} label={`Decrease ${product.name} quantity`} onClick={() => changeQuantity(key, -1)} />
                      <output aria-label={`${product.name} quantity`}>{quantity}</output>
                      <IconButton icon={Plus} label={`Increase ${product.name} quantity`} onClick={() => changeQuantity(key, 1)} disabled={quantity >= variant.stock} />
                    </div>
                  </div>
                  <div className="cart-item-total"><strong>{money(variant.price * quantity)}</strong><IconButton icon={Trash2} label={`Remove ${product.name} from cart`} onClick={() => changeQuantity(key, -quantity)} /></div>
                </article>)}
              </div>
              <div className="cart-summary">
                <p className="flex justify-between"><span>Subtotal</span><strong>{money(total)}</strong></p>
                <ShopButton href="/checkout">Checkout</ShopButton>
                <button className="text-link cart-continue" type="button" onClick={() => setPanel(null)}>Continue Shopping</button>
              </div>
            </>}
        </>}
        {(panel?.type === "search" || panel?.type === "wishlist") && <div className="panel-list">
          {panel.type === "search" && <label className="search-field"><Search /><input type="search" aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chairs, sofas, lighting…" /></label>}
          {(panel.type === "search" ? searchResults : products.filter(({ id }) => saved.includes(id))).map((item) => <div className="panel-product" key={item.id}>
            <Link href={productHref(item.id)} onClick={() => setPanel(null)}><Photo src={item.imageSrc || item.variants[0].imageSrc} alt="" width={627} height={627} /><span>{item.name}<small>{money(item.price)}</small></span></Link>
            <IconButton icon={ShoppingBag} label={`Add ${item.name} to cart`} onClick={() => add(item)} disabled={!item.variants[0].stock} />
          </div>)}
          {panel.type === "search" && searchResults.length === 0 && <p>No matching products.</p>}
          {panel.type === "wishlist" && saved.length === 0 && <p>Your wishlist is empty.</p>}
        </div>}
        {panel?.type === "blog" && <div className="panel-list">{articles.map((article) => <button type="button" className="article-link" key={article.title} onClick={() => open("article", article.title, article)}>{article.title}<ArrowRight /></button>)}</div>}
        {panel?.type === "article" && <div className="editorial-panel"><Photo name={panel.item.image} alt="" /><p>{panel.item.body}</p></div>}
        {panel?.type === "gallery" && <div className="editorial-panel"><Photo name={panel.item} alt="Furniture and interior inspiration" /></div>}
        {panel?.type === "menu" && <nav className="mobile-nav" aria-label="Mobile navigation">
          {[["Home", "#home"], ["Shop", "#products"], ["Categories", "#categories"], ["About Us", "#about"], ["Contact Us", "#contact"], ["Blog", "#blog"]].map(([label, href]) => <a key={href} href={(href === "#contact" ? "" : home) + href} onClick={() => { if (href === "#products") browse(); setPanel(null); }}>{label}<ArrowRight /></a>)}
          <Link href="/account" onClick={() => setPanel(null)}>My Account <ArrowRight /></Link>
        </nav>}
        {(panel?.type === "privacy" || panel?.type === "terms") && <p className="editorial-panel">Contact the store for current policy information.</p>}
      </Overlay>
    </>
  );
}
