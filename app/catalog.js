export const products = [
  { id: "wooden-sofa", name: "Wooden Sofa Chair", type: "Chair", price: 80, original: 160, rating: "4.9", image: "wooden-sofa", groups: ["latest", "best"], timed: true },
  { id: "circular-sofa", name: "Circular Sofa Chair", type: "Chair", price: 108, original: 120, rating: "5.0", image: "circular-sofa", groups: ["latest", "featured"] },
  { id: "nightstand", name: "Wooden Nightstand", type: "Nightstand", price: 54, original: 60, rating: "4.8", image: "nightstand", groups: ["latest", "best"] },
  { id: "recliner-wood", name: "Recliner Chair Wood", type: "Chair", price: 105, original: 150, rating: "5.0", image: "recliner-wood", groups: ["latest", "best", "featured"] },
  { id: "recliner-steel", name: "Recliner Chair Steel", type: "Chair", price: 80, original: 100, rating: "4.9", image: "recliner-steel", groups: ["best", "featured"] },
  { id: "pendant", name: "Brass Pendant Light", type: "Lighting", price: 63, original: 70, rating: "4.9", image: "lighting", groups: ["featured"] },
  { id: "classic-sofa", name: "Classic Tufted Sofa", type: "Sofa", price: 297, original: 330, rating: "4.8", image: "sofa", groups: ["featured"] },
];

export const categories = [
  { title: "Chairs", type: "Chair", count: "1500+", image: "chairs", intro: "Lorem ipsum dolor sit amet, consectetur adipiscing elit", names: ["Gaming Chair", "Lounge Chair", "Folding Chair", "Dining Chair", "Office Chair", "Armchair", "Bar Stool", "Club Chair"] },
  { title: "Sofa", type: "Sofa", count: "750+", image: "sofa", names: ["Reception Sofa", "Sectional Sofa", "Armless Sofa", "Curved Sofa"] },
  { title: "Lighting", type: "Lighting", count: "450+", image: "lighting", names: ["Table Lights", "Floor Lights", "Ceiling Lights", "Wall Lights"] },
];

export const rooms = [
  { name: "Living Room", count: "2,500+", image: "living", type: "Sofa" },
  { name: "Bed Room", count: "1,500+", image: "flash-sofa", type: "Nightstand" },
  { name: "Dining Room", count: "850+", image: "blog-3", type: "Chair" },
];

export const tabs = [
  { label: "All Products", value: "all" },
  { label: "Latest Products", value: "latest" },
  { label: "Best Sellers", value: "best" },
  { label: "Featured Products", value: "featured" },
];

export const testimonials = [
  { name: "Leslie Alexander", role: "Architecture", image: "leslie" },
  { name: "Jenny Wilson", role: "Interior Designer", image: "jenny" },
];

export const articles = [
  { title: "Furniture Trends 2024: What's Hot and What's Not", date: "15 April 2024", image: "blog-1", body: "Warm wood tones, curved silhouettes, and textured upholstery can bring softness to a room. Start with the pieces you use every day, then choose materials and colours that work with what you already own." },
  { title: "The Ultimate Guide to Choosing the Perfect Sofa", date: "14 April 2024", image: "blog-2", body: "Measure the seating area and every doorway along the delivery route. Think about seat depth, cushion firmness, and how much everyday wear your upholstery will need to handle." },
  { title: "Choosing the Right Dining Table for Your Lifestyle", date: "12 April 2024", image: "blog-3", body: "Choose a table by the number of people you seat most days. Leave enough room to pull chairs back, and consider an extending table if you host larger groups occasionally." },
];

export const faqs = [
  ["What types of furniture do you offer?", "Browse our chairs, sofas, nightstands, and lighting collections."],
  ["What payment methods do you accept?", "You can choose Cash on Delivery at checkout. Online payment is available as a demo."],
  ["Can I track my furniture delivery?", "Open My Account to see the status of orders you placed while signed in. For a guest order, contact us with your order reference."],
  ["What is your return policy?", "Contact our team for current return information."],
  ["What materials are used in your furniture?", "Materials vary by product. Contact us for details about a specific piece."],
  ["Are there any discounts or promotions available?", "See our Flash Sale and Deals of the Day for current offers."],
];

export const placeholder = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore.";
export const review = "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa";
export const money = (amount) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
