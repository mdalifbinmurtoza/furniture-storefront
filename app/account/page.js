import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, LockKeyhole, LogOut, MapPin, Package, Pencil } from "lucide-react";
import { addressText } from "../contact";
import { money } from "../catalog";
import { currentCustomer } from "../server/customer-auth";
import { readCustomerProfile } from "../server/customer-profile";
import { listCustomerOrders } from "../server/store";
import { signOutCustomer } from "./actions";
import { OrderBadge, orderDate } from "./order-ui";
import CustomerAvatar from "./customer-avatar";

export const metadata = { title: "My Account | Furniture." };
export const dynamic = "force-dynamic";

export default async function MyAccountPage() {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  const [orders, profile] = await Promise.all([listCustomerOrders(customer.id), readCustomerProfile(customer.id)]);

  return (
    <main className="container customer-main">
      <div className="customer-page-title">
        <h1>My Account</h1>
        <form action={signOutCustomer}><button className="text-link inline-flex items-center"><LogOut aria-hidden="true" /> Sign Out</button></form>
      </div>
      <div className="customer-dashboard">
        <aside className="customer-card customer-account-sidebar" aria-labelledby="customer-profile-title">
          <div className="customer-profile">
            <CustomerAvatar customer={profile} />
            <div><h2 id="customer-profile-title">{profile.name}</h2><p>{profile.email}</p>{profile.phone && <p>{profile.phone}</p>}</div>
          </div>
          <nav aria-label="Account settings">
            <Link href="/account/profile"><Pencil aria-hidden="true" /> Edit Profile</Link>
            <Link href="/account/profile#delivery-address"><MapPin aria-hidden="true" /> Saved Delivery Address</Link>
            {profile.address && <p>{addressText(profile.address)}</p>}
            <Link href="/account/password"><LockKeyhole aria-hidden="true" /> Change Password</Link>
          </nav>
        </aside>
        <section className="customer-card customer-history" aria-labelledby="customer-history-title">
          <div className="customer-history-heading">
            <h2 id="customer-history-title">Order History</h2>
            {orders.length > 0 && <a href="/account" className="text-link">Refresh</a>}
          </div>
          {orders.length ? (
            <ul className="customer-orders">
              {orders.map(({ id, status, receipt }) => (
                <li key={id}>
                  <div className="customer-order-info">
                    <Link href={`/account/orders/${id}`}>Order #{id.slice(0, 8).toUpperCase()}</Link>
                    <time dateTime={receipt.createdAt}>{orderDate(receipt.createdAt)}</time>
                  </div>
                  <OrderBadge status={status} />
                  <strong>{money(receipt.summary.total)}</strong>
                  <Link className="customer-order-link" href={`/account/orders/${id}`} aria-label={`View order ${id.slice(0, 8).toUpperCase()}`}><ArrowRight aria-hidden="true" /></Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="customer-orders-empty">
              <Package aria-hidden="true" />
              <p>You haven’t placed an order with this account yet.</p>
              <Link className="pill green-pill" href="/#products">Shop Products <ArrowRight aria-hidden="true" /></Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
