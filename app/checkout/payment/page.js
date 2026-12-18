import { PaymentCheckout } from "../checkout-flow";
import { readCatalog } from "../../server/store";
import { currentCustomer } from "../../server/customer-auth";

export const metadata = { title: "Payment | Furniture." };
export const dynamic = "force-dynamic";

export default async function PaymentPage() {
  const customerId = (await currentCustomer())?.id ?? null;
  return <PaymentCheckout key={customerId ?? "guest"} products={await readCatalog()} customerId={customerId} />;
}
