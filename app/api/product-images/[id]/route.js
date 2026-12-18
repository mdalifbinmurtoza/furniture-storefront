import { orderIdPattern, shopCall } from "../../../server/store";

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!orderIdPattern.test(id)) return new Response(null, { status: 404 });
  const image = await shopCall("readProductImage", id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
