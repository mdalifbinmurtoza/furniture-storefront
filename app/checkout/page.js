import { DeliveryCheckout } from "./checkout-flow";
import { readCatalog } from "../server/store";
import { currentCustomer } from "../server/customer-auth";
import { readCustomerProfile } from "../server/customer-profile";

export const metadata = { title: "Checkout | Furniture." };

export default async function CheckoutPage({ searchParams }) {
  const mode = (await searchParams).mode === "buy-now" ? "buy-now" : "cart";
  const customer = await currentCustomer();
  const profile = customer ? await readCustomerProfile(customer.id) : null;
  const contact = profile ? { ...customer, phone: profile.phone, ...profile.address } : null;
  return <DeliveryCheckout key={`${mode}:${customer?.id ?? "guest"}`} mode={mode} products={await readCatalog()} customer={contact} />;
}
