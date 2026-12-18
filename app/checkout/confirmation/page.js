import { OrderConfirmation } from "../checkout-flow";
import { currentCustomer } from "../../server/customer-auth";

export const metadata = { title: "Order Confirmation | Furniture." };
export const dynamic = "force-dynamic";

export default async function ConfirmationPage() {
  const customerId = (await currentCustomer())?.id ?? null;
  return <OrderConfirmation key={customerId ?? "guest"} customerId={customerId} />;
}
