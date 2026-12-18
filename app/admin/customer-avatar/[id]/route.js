import { adminSession } from "../../../server/admin-auth";
import { currentCustomer } from "../../../server/customer-auth";
import { readCustomerAvatar } from "../../../server/customer-profile";
import { orderIdPattern } from "../../../server/store";
import { imageType } from "../../../server/image-type";

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!orderIdPattern.test(id)) return new Response(null, { status: 404 });
  const customer = await currentCustomer();
  if (customer?.id !== id && !(await adminSession())) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
  const avatar = await readCustomerAvatar(id);
  const type = avatar ? imageType(avatar) : null;
  if (!type) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return new Response(avatar, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
