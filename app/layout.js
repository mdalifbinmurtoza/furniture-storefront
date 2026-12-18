import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata = {
  title: "Furniture. | Modern Furniture Collection",
  description: "Explore chairs, sofas, lighting, and furniture for every room.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
