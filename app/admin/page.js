import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Box, ClipboardList, LockKeyhole, LogOut, Mail, Package, Plus, Search, TriangleAlert, UsersRound } from "lucide-react";
import { money } from "../catalog";
import { orderStatuses } from "../order-status";
import { Photo } from "../store-ui";
import { adminSession, hasAdmin, localSetupAllowed } from "../server/admin-auth";
import { listCustomers, readCustomerProfile } from "../server/customer-profile";
import { listOrders, readCatalog, readProduct, shopCall } from "../server/store";
import { signOut } from "./actions";
import { LoginForm, ProductForm, StatusForm } from "./forms";
import Customers from "./customers";
import "./admin.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Store Admin | Furniture.", robots: { index: false, follow: false } };
const notices = { added: "Product added.", updated: "Product updated.", deleted: "Product deleted.", status: "Order status updated." };

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "Asia/Dhaka" });

function Badge({ status, children }) {
  return <span className={`admin-badge admin-badge-${status}`}>{children || orderStatuses[status]}</span>;
}

function Products({ products, q }) {
  const filtered = products.filter((product) => `${product.name} ${product.type}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="admin-card admin-table-card">
      <div className="admin-table-toolbar">
        <h2>All Products</h2>
        <form className="admin-search" action="/admin">
          <Search aria-hidden="true" /><input name="q" type="search" defaultValue={q} aria-label="Search products" placeholder="Search products" />
        </form>
      </div>
      <div className="admin-table-scroll">
        <table>
          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Variations</th><th>Stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {filtered.map((product) => {
              const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
              return (
                <tr key={product.id}>
                  <td><Link className="admin-table-product" href={`/admin?edit=${encodeURIComponent(product.id)}`}><Photo src={product.imageSrc || product.variants[0].imageSrc} alt="" /><strong>{product.name}</strong></Link></td>
                  <td>{product.type}</td><td>{money(product.price)}</td><td>{product.variants.length}</td>
                  <td><Badge status={stock === 0 ? "cancelled" : stock <= 5 ? "pending" : "delivered"}>{stock === 0 ? "Out of stock" : `${stock} in stock`}</Badge></td>
                  <td><Link className="admin-text-button" href={`/admin?edit=${encodeURIComponent(product.id)}`} aria-label={`Edit ${product.name}`}>Edit</Link></td>
                </tr>
              );
            })}
            {!filtered.length && <tr><td className="admin-empty" colSpan={6}>{q ? "No matching products." : "No products yet."}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Orders({ orders, status }) {
  const filtered = orders.filter((order) => !status || order.status === status);
  return (
    <section className="admin-card admin-table-card">
      <div className="admin-table-toolbar">
        <h2>All Orders</h2>
        <form className="admin-filter" action="/admin">
          <input type="hidden" name="view" value="orders" />
          <select name="status" aria-label="Filter by order status" defaultValue={status}>
            <option value="">All statuses</option>
            {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button className="admin-button">Apply</button>
        </form>
      </div>
      <div className="admin-table-scroll">
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {filtered.map(({ id, receipt, status: current, delivery }) => (
              <tr key={id}>
                <td><Link className="admin-text-button" href={`/admin?view=orders&order=${id}`}>#{id.slice(0, 8).toUpperCase()}</Link></td>
                <td>{delivery.name}</td><td>{dateFormat.format(new Date(receipt.createdAt))}</td><td>{money(receipt.summary.total)}</td>
                <td>{receipt.paymentMethod === "cash" ? "Cash on Delivery" : "Online demo"}</td><td><Badge status={current} /></td>
                <td><Link className="admin-text-button" href={`/admin?view=orders&order=${id}`} aria-label={`View order ${id.slice(0, 8)}`}>View</Link></td>
              </tr>
            ))}
            {!filtered.length && <tr><td className="admin-empty" colSpan={7}>{status ? "No orders match this status." : "No orders yet."}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function OrderDetail({ order }) {
  const { receipt, delivery, status } = order;
  return (
    <div className="admin-order-detail">
      <section className="admin-card">
        <div className="admin-section-heading"><h2>Order Items</h2><Badge status={status} /></div>
        <dl className="admin-order-lines">
          {receipt.summary.items.map((item) => (
            <div key={item.key}><dt>{item.name}<small>{item.variant} · Qty {item.quantity}</small></dt><dd>{money(item.total)}</dd></div>
          ))}
          <div><dt>Subtotal</dt><dd>{money(receipt.summary.subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{receipt.summary.shipping ? money(receipt.summary.shipping) : "Free"}</dd></div>
          <div className="admin-order-total"><dt>Total</dt><dd>{money(receipt.summary.total)}</dd></div>
        </dl>
      </section>
      <div className="admin-order-side">
        <section className="admin-card">
          <h2>Customer & Delivery</h2>
          <address>
            <strong>{delivery.name}</strong><br />{delivery.email}<br />{delivery.phone}<br />
            {delivery.address}<br />{delivery.city} {delivery.postalCode}<br />{delivery.country}
          </address>
        </section>
        <section className="admin-card">
          <h2>Payment & Status</h2>
          <p className="admin-status-note">{receipt.paymentMethod === "cash" ? "Cash on Delivery" : "Online payment demo"} · {receipt.paymentStatus}</p>
          <StatusForm key={status} id={order.id} status={status} />
        </section>
      </div>
    </div>
  );
}

function AdminLogin({ setup, local }) {
  return (
    <main className="admin-login">
      <div className="admin-card">
        <span className="admin-login-icon"><LockKeyhole aria-hidden="true" /></span>
        <h1>{setup ? "Set up Store Admin" : "Store Admin"}</h1>
        {setup && local && <p>Choose a password with at least 12 characters.</p>}
        {setup && !local ? <p>Open the local preview to create the admin password.</p> : <LoginForm setup={setup} />}
        <Link href="/" className="admin-text-button"><ArrowLeft /> Back to storefront</Link>
      </div>
    </main>
  );
}

function Subscribers({ subscribers }) {
  return (
    <section className="admin-card admin-table-card">
      <div className="admin-table-toolbar"><h2>Newsletter Subscribers</h2><span>{subscribers.length} subscribed</span></div>
      <div className="admin-table-scroll">
        <table>
          <thead><tr><th scope="col">Email address</th><th scope="col">Subscribed on</th></tr></thead>
          <tbody>
            {subscribers.map(({ email, subscribed_at: date }) => (
              <tr key={email}><td>{email}</td><td><time dateTime={date}>{dateFormat.format(new Date(date))}</time></td></tr>
            ))}
            {!subscribers.length && <tr><td className="admin-empty" colSpan={2}>No newsletter subscribers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function AdminPage({ searchParams }) {
  if (!(await adminSession())) {
    const setup = !(await hasAdmin());
    return <AdminLogin setup={setup} local={setup && await localSetupAllowed()} />;
  }

  const params = await searchParams;
  const view = ["orders", "customers", "subscribers"].includes(params.view) ? params.view : "products";
  const q = typeof params.q === "string" ? params.q.slice(0, 120) : "";
  const selectedStatus = typeof params.status === "string" && Object.hasOwn(orderStatuses, params.status) ? params.status : "";
  const [products, orders, entry, customer, subscribers] = await Promise.all([
    view === "products" ? readCatalog() : [],
    view === "products" || view === "orders" ? listOrders() : [],
    view === "products" && typeof params.edit === "string" ? readProduct(params.edit) : null,
    view === "customers" && typeof params.customer === "string" ? readCustomerProfile(params.customer) : null,
    view === "subscribers" ? shopCall("listNewsletterSubscribers") : [],
  ]);
  const editing = view === "products" && (params.new === "1" || typeof params.edit === "string");
  const order = view === "orders" && typeof params.order === "string" ? orders.find(({ id }) => id === params.order) : null;
  const customers = view === "customers" && !customer ? await listCustomers() : [];
  const title = view === "subscribers" ? "Subscriber" : view === "customers" ? customer?.name || "Customers" : view === "orders" ? order ? `Order #${order.id.slice(0, 8).toUpperCase()}` : "Orders" :
    editing ? entry ? "Edit Product" : params.new === "1" ? "Add Product" : "Product Unavailable" : "Products";
  const notice = typeof params.notice === "string" && Object.hasOwn(notices, params.notice) ? notices[params.notice] : "";
  const lowStock = products.filter((product) => product.variants.some(({ stock }) => stock <= 5)).length;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand"><span>F</span><div>Furniture.<small>Store Admin</small></div></Link>
        <nav aria-label="Admin navigation">
          <Link href="/admin" aria-current={view === "products" ? "page" : undefined}><Package /> Products</Link>
          <Link href="/admin?view=orders" aria-current={view === "orders" ? "page" : undefined}><ClipboardList /> Orders</Link>
          <Link href="/admin?view=customers" aria-current={view === "customers" ? "page" : undefined}><UsersRound /> Customers</Link>
          <Link href="/admin?view=subscribers" aria-current={view === "subscribers" ? "page" : undefined}><Mail aria-hidden="true" /> Subscriber</Link>
        </nav>
        <Link href="/" className="admin-store-link">View Store <ArrowUpRight /></Link>
      </aside>
      <main className="admin-main">
        <div className="admin-topbar">
          <span>Store Admin</span>
          <form action={signOut}><button className="admin-text-button"><LogOut /> Sign Out</button></form>
        </div>
        <div className="admin-content">
          <div className="admin-page-title">
            <div>
              {editing && <Link href="/admin" className="admin-text-button"><ArrowLeft /> Products</Link>}
              {order && <Link href="/admin?view=orders" className="admin-text-button"><ArrowLeft /> Orders</Link>}
              {customer && <Link href="/admin?view=customers" className="admin-text-button"><ArrowLeft /> Customers</Link>}
              <h1>{title}</h1>
            </div>
            {view === "products" && !editing && <Link className="admin-button admin-primary" href="/admin?new=1"><Plus /> Add Product</Link>}
          </div>
          {notice && <p className="admin-notice" role="status">{notice}</p>}
          {view === "products" && !editing && (
            <>
              <div className="admin-stats">
                <div className="admin-card"><Box /><span>Products</span><strong>{products.length}</strong></div>
                <div className="admin-card"><TriangleAlert /><span>Products with low stock</span><strong>{lowStock}</strong></div>
                <Link className="admin-card" href="/admin?view=orders&status=pending"><ClipboardList /><span>Pending orders</span><strong>{orders.filter(({ status }) => status === "pending").length}</strong></Link>
              </div>
              <Products products={products} q={q} />
            </>
          )}
          {view === "products" && editing && (entry || params.new === "1" ? <ProductForm key={entry?.product.id || "new"} entry={entry} /> : <p>This product is no longer available.</p>)}
          {view === "orders" && (order ? <OrderDetail order={order} /> : <Orders orders={orders} status={selectedStatus} />)}
          {view === "customers" && <Customers customers={customers} customer={customer} q={q} />}
          {view === "subscribers" && <Subscribers subscribers={subscribers} />}
        </div>
      </main>
    </div>
  );
}
