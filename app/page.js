import Storefront from "./storefront";
import { readCatalog } from "./server/store";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  return <Storefront products={await readCatalog()} />;
}
