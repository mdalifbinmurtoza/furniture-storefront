import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { money } from "../../../catalog";
import { currentCustomer } from "../../../server/customer-auth";
import { orderIdPattern, readCustomerOrder } from "../../../server/store";
import { Photo } from "../../../store-ui";
import { OrderBadge, orderDate } from "../../order-ui";

export const metadata = { title: "Order Details | Furniture." };
export const dynamic = "force-dynamic";

export default async function CustomerOrderPage({ params }) {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  const { id } = await params;
  const order = orderIdPattern.test(id) ? await readCustomerOrder(customer.id, id) : null;
  if (!order) notFound();

  const { receipt, delivery, status, updated } = order;
  const { summary } = receipt;
  return (
    <main className="container customer-main">
      <Link href="/account" className="text-link inline-flex items-center"><ArrowLeft aria-hidden="true" /> Order History</Link>
      <div className="customer-page-title customer-detail-title">
        <h1>Order #{id.slice(0, 8).toUpperCase()}</h1>
        <OrderBadge status={status} />
      </div>
      <p className="customer-order-dates">Placed {orderDate(receipt.createdAt)} · Status updated {orderDate(updated)}</p>
      <div className="customer-order-detail">
        <section className="customer-card">
          <h2>Order Items</h2>
          <ul className="customer-detail-items">
            {summary.items.map((item) => (
              <li key={item.key}>
                <Photo src={item.imageSrc || (item.image && `/images/${item.image}.jpg`)} alt="" />
                <div><strong>{item.name}</strong><small>{item.variant} · Qty {item.quantity}</small></div>
                <strong>{money(item.total)}</strong>
              </li>
            ))}
          </ul>
          <dl className="customer-order-totals">
            <div><dt>Subtotal</dt><dd>{money(summary.subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>{summary.shipping ? money(summary.shipping) : "Free"}</dd></div>
            <div><dt>Total</dt><dd>{money(summary.total)}</dd></div>
          </dl>
        </section>
        <aside className="customer-card customer-delivery">
          <h2>Delivery Details</h2>
          <address>
            <strong>{delivery.name}</strong><br />
            {delivery.address}<br />{delivery.city} {delivery.postalCode}<br />{delivery.country}
          </address>
          <h2>Payment</h2>
          <p>{receipt.paymentMethod === "cash" ? "Cash on Delivery" : "Online Payment Demo"}</p>
        </aside>
      </div>
    </main>
  );
}
