import { readCatalog } from "../../server/store";
import { catalogueCategories, catalogueRows } from "../feed";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const origin = new URL(request.url).origin;
  const rows = catalogueRows(await readCatalog(), origin);
  return Response.json(catalogueCategories(rows, origin), { headers: { "Cache-Control": "no-store" } });
}
