import { readCatalog } from "../../server/store";
import { catalogueCsv, catalogueRows } from "../feed";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const url = new URL(request.url);
  const rows = catalogueRows(await readCatalog(), url.origin, url.searchParams.get("category"));
  return new Response(catalogueCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="catalogue.csv"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
