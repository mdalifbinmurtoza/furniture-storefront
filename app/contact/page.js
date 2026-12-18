import Storefront from "../storefront";
import { readCatalog } from "../server/store";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Contact Us | Furniture.",
  description: "Get in touch with Furniture. for product questions, order support, delivery information, and other inquiries.",
};

export default async function ContactPage() {
  return <Storefront products={await readCatalog()} contact />;
}
