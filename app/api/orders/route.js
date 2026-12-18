import { after } from "next/server";
import { isPaymentMethod, normalizeDelivery } from "../../checkout/order";
import { orderIdPattern, shopCall } from "../../server/store";
import { currentCustomer } from "../../server/customer-auth";
import { sendOrderEmail } from "../../server/order-email";

export async function POST(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Send order details as JSON." }, { status: 415 });
  }
  let input;
  try {
    const body = await request.text();
    if (body.length > 8192) return Response.json({ error: "Order details are too long." }, { status: 413 });
    input = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid order details." }, { status: 400 });
  }

  const { id, items, delivery: address, paymentMethod, expectedTotal } = input || {};
  const delivery = normalizeDelivery(address);
  if (!delivery || !isPaymentMethod(paymentMethod) || typeof id !== "string" || !orderIdPattern.test(id) ||
      !items || typeof items !== "object" || Array.isArray(items)) {
    return Response.json({ error: "Check your delivery and payment details, then try again." }, { status: 400 });
  }

  const orderId = id.toLowerCase();
  try {
    const customerId = (await currentCustomer())?.id ?? null;
    if (Object.hasOwn(input, "customerId") && input.customerId !== customerId) {
      return Response.json({ error: "Your sign-in changed. Return to checkout and review your details." }, { status: 409 });
    }
    const result = await shopCall("placeOrder", { orderId, items, delivery, paymentMethod, expectedTotal, customerId });
    if (result.status === 201) {
      after(() => sendOrderEmail({ receipt: result.payload, delivery, hasAccount: Boolean(customerId) }));
    }
    return Response.json(result.payload, { status: result.status });
  } catch (error) {
    console.error("Order storage failed", error.code || error.name);
    return Response.json({ error: "Your order could not be saved. Please try again." }, { status: 500 });
  }
}
