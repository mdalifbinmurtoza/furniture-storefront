import Storefront from "../storefront";
import { readCatalog } from "../server/store";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Calendly | Furniture.",
  description: "Schedule a 30-minute meeting with Furniture.",
};

export default async function CalendlyPage() {
  return <Storefront products={await readCatalog()} calendly />;
}
