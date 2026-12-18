import Link from "next/link";
import { Search } from "lucide-react";
import { addressText } from "../contact";
import CustomerAvatar from "../account/customer-avatar";
import CustomersRefresh from "./customers-refresh";

function CustomerDetail({ customer }) {
  return (
    <section className="admin-card admin-customer-detail">
      <CustomerAvatar customer={customer} className="admin-customer-avatar" />
      <div>
        <h2>Customer Details</h2>
        <dl>
          <div><dt>Name</dt><dd>{customer.name}</dd></div>
          <div><dt>Email address</dt><dd>{customer.email}</dd></div>
          <div><dt>Phone number</dt><dd>{customer.phone || "No phone number saved"}</dd></div>
          <div><dt>Delivery address</dt><dd>{addressText(customer.address) || "No delivery address saved"}</dd></div>
        </dl>
      </div>
    </section>
  );
}

export default function Customers({ customers, customer, q }) {
  if (customer) return <><CustomersRefresh /><CustomerDetail customer={customer} /></>;
  const search = q.toLowerCase();
  const filtered = customers.filter((item) => `${item.name} ${item.email} ${item.phone}`.toLowerCase().includes(search));
  return (
    <section className="admin-card admin-table-card">
      <CustomersRefresh />
      <div className="admin-table-toolbar">
        <h2>All Customers</h2>
        <form className="admin-search" action="/admin">
          <input type="hidden" name="view" value="customers" />
          <Search aria-hidden="true" />
          <input name="q" type="search" aria-label="Search customers" placeholder="Search customers" defaultValue={q} />
        </form>
      </div>
      <div className="admin-table-scroll">
        <table className="admin-customer-table">
          <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Saved Address</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td><Link className="admin-table-product" href={`/admin?view=customers&customer=${item.id}`}>
                  <CustomerAvatar customer={item} className="admin-customer-avatar" /><strong>{item.name}</strong>
                </Link></td>
                <td>{item.email}</td>
                <td>{item.phone || "—"}</td>
                <td>{addressText(item.address) || "—"}</td>
                <td><Link className="admin-text-button" href={`/admin?view=customers&customer=${item.id}`} aria-label={`View ${item.name}`}>View</Link></td>
              </tr>
            ))}
            {!filtered.length && <tr><td className="admin-empty" colSpan={5}>{q ? "No matching customers." : "No customers have registered yet."}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
