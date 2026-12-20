import { notFound } from "next/navigation";
import { readCatalog, readProduct } from "../../server/store";
import Storefront from "../../storefront";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const product = (await readProduct((await params).id))?.product;
  if (!product) return {};
  return { title: product.name + " | Furniture.", description: product.description };
}

export default async function ProductPage({ params, searchParams }) {
  const products = await readCatalog();
  const { id } = await params;
  const product = products.find((item) => item.id === id);
  if (!product) notFound();
  const requestedVariant = (await searchParams).variant;
  const initialVariantId = product.variants.find((variant) => variant.id === requestedVariant)?.id || product.variants[0].id;
  return <Storefront key={`${product.id}:${initialVariantId}`} detail={product} products={products} initialVariantId={initialVariantId} />;
}
