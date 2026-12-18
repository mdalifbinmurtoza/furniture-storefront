import { products } from "./catalog";

const details = {
  "wooden-sofa": {
    description: "A button-tufted accent chair with a cushioned seat and exposed wooden legs. Its upright profile works beside a sofa, in a reading corner, or around a dining table.",
    materials: "Woven upholstery, foam cushioning, wood frame",
    care: "Vacuum with a soft brush attachment and blot spills with a clean cloth.",
    options: [["stone", "Stone", "#b5ada2", 12], ["sand", "Sand", "#d4bd9a", 6, 89], ["charcoal", "Charcoal", "#464748", 0, 89]],
    review: "The high back makes it a comfortable reading chair, and the wooden legs look great with my side table.",
  },
  "circular-sofa": {
    description: "A generous circular seat with a deep tufted cushion and an open woven frame. The rounded silhouette softens a living room or makes a comfortable spot to settle into with a book.",
    materials: "Woven rattan frame, fabric upholstery, foam cushion",
    care: "Dust the frame with a soft cloth and spot-clean the cushion.",
    options: [["oat", "Oat", "#c8b39e", 9], ["linen", "Natural Linen", "#e8dbc6", 5, 118], ["clay", "Clay", "#a56954", 0, 118]],
    review: "The cushion is deep and soft, and the rounded frame fits nicely beside my sofa.",
  },
  nightstand: {
    description: "A compact wooden nightstand with two drawers for keeping bedside essentials close. Tapered legs and understated pulls make it easy to coordinate with different bed frames.",
    materials: "Wood frame and drawer fronts, metal pulls",
    care: "Wipe with a lightly damp cloth and dry promptly. Use a coaster for drinks.",
    options: [["oak", "Natural Oak", "#bd8751", 14], ["walnut", "Walnut", "#73513a", 7, 59], ["black", "Black", "#333533", 0, 59]],
    review: "The two drawers keep my bedside tidy without taking up much floor space.",
  },
  "recliner-wood": {
    description: "A padded recliner with a gently curved wood base, cushioned headrest, and matching armrests. The tall back and reclining seat make it suited to reading or unwinding.",
    materials: "Wood base, fabric upholstery, foam cushioning",
    care: "Dust the wood with a soft cloth and spot-clean the upholstery.",
    options: [["taupe", "Taupe", "#9f9587", 8], ["cream", "Cream", "#ddd2c0", 4, 115], ["charcoal", "Charcoal", "#464748", 0, 115]],
    review: "The headrest is comfortable, and I like the warmer look of the wooden base.",
  },
  "recliner-steel": {
    description: "A cushioned recliner with a steel base, a segmented back, and padded arms. It offers a supportive seat for a lounge, media room, or quiet corner.",
    materials: "Steel base, fabric upholstery, foam cushioning",
    care: "Dust the base regularly and blot spills with a clean, dry cloth.",
    options: [["silver", "Silver Gray", "#b3b4b5", 10], ["slate", "Slate", "#67717a", 3, 90], ["cream", "Cream", "#e1d7c6", 0, 90]],
    review: "The padded arms are comfortable and the silver-gray fabric is easy to pair with my other furniture.",
  },
  pendant: {
    description: "A dome-shaped pendant with a warm metal finish and a downward-facing shade. Hang it above a dining table or kitchen island to bring light closer to the surface.",
    materials: "Metal shade and ceiling canopy",
    care: "Turn off the power and let the light cool before dusting with a dry cloth.",
    options: [["brass", "Antique Brass", "#ae7b42", 15], ["bronze", "Bronze", "#77533c", 6, 69], ["black", "Matte Black", "#363636", 0, 69]],
    review: "The dome creates a warm pool of light over my dining table.",
  },
  "classic-sofa": {
    description: "A tufted sofa with softly curved arms, raised wooden legs, and a single bench cushion. Its tailored shape pairs well with both modern and traditional furniture.",
    materials: "Fabric upholstery, foam cushioning, wood legs",
    care: "Vacuum with a soft brush attachment and rotate loose cushions regularly.",
    options: [["ivory", "Ivory", "#d7d1c4", 5], ["warm-gray", "Warm Gray", "#a49a8d", 2, 319], ["olive", "Olive", "#6d7553", 0, 319]],
    review: "The curved arms and tufted back give the room a more finished look.",
  },
};

export function getProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;

  const { options, ...content } = details[id];
  return {
    ...product,
    ...content,
    legacyVariantId: options[0][0],
    variants: options.map(([variantId, label, color, stock, price = product.price]) => ({
      id: variantId, label, color, stock, price,
      imageSrc: `/images/products/${id}/${variantId}.webp`,
    })),
  };
}

export function productHref(id) {
  return "/products/" + id;
}

export function relatedProducts(product, catalog) {
  const other = catalog.filter(({ id }) => id !== product.id);
  return [
    ...other.filter(({ type }) => type === product.type),
    ...other.filter(({ type }) => type !== product.type),
  ].slice(0, 3);
}
