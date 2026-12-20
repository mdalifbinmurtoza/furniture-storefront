import { cartKey } from "../cart.js";
import { ecommerceCurrency } from "../ecommerce.js";

const columns = ["id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "brand", "item_group_id", "product_type", "google_product_category", "custom_label_0", "color", "material", "inventory"];
const googleCategories = { chair: "443", chairs: "443", sofa: "460", sofas: "460", nightstand: "462", nightstands: "462", lighting: "594" };
const money = (amount) => `${amount.toFixed(2)} ${ecommerceCurrency}`;
const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

function imageLink(product, variant, origin) {
  const image = variant.imageSrc || product.imageSrc || (product.image && `/images/enhanced/${product.image}.webp`);
  if (!image) return "";
  try {
    // The bundled product photos have JPEG equivalents for catalogue compatibility.
    const path = image.replace(/^(\/images\/products\/[a-z0-9-]+\/[a-z0-9-]+)\.webp$/i, "$1.jpg");
    const url = new URL(path, origin);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export function catalogueRows(products, origin, category = null) {
  return products.filter((product) => category === null || product.type === category).flatMap((product) => product.variants.map((variant) => {
    const link = new URL(`/products/${encodeURIComponent(product.id)}`, origin);
    link.searchParams.set("variant", variant.id);
    const discounted = product.original > variant.price;
    return {
      id: cartKey(product, variant),
      title: `${product.name} - ${variant.label}`.slice(0, 150),
      description: product.description,
      availability: variant.stock > 0 ? "in stock" : "out of stock",
      condition: "new",
      price: money(discounted ? product.original : variant.price),
      sale_price: discounted ? money(variant.price) : "",
      link: link.href,
      image_link: imageLink(product, variant, origin),
      brand: "Furniture.",
      item_group_id: `group-${product.id}`,
      product_type: product.type,
      google_product_category: Object.hasOwn(googleCategories, product.type.toLowerCase()) ? googleCategories[product.type.toLowerCase()] : "",
      custom_label_0: product.type,
      color: variant.label,
      material: product.materials || "",
      inventory: variant.stock,
    };
  }));
}

export function catalogueCsv(rows) {
  return [columns.join(","), ...rows.map((row) => columns.map((column) => quote(row[column])).join(","))].join("\r\n") + "\r\n";
}

export function catalogueCategories(rows, origin) {
  const feedUrl = new URL("/catalogue/feed.csv", origin);
  const categories = new Map();
  for (const row of rows) categories.set(row.product_type, (categories.get(row.product_type) || 0) + 1);
  return {
    feed_url: feedUrl.href,
    items: rows.length,
    missing_image_items: rows.filter((row) => !row.image_link).length,
    categories: [...categories].sort(([a], [b]) => a.localeCompare(b)).map(([category, items]) => {
      const url = new URL(feedUrl);
      url.searchParams.set("category", category);
      return { category, items, feed_url: url.href };
    }),
  };
}
