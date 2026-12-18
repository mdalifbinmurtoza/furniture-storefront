import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata = {
  title: "Furniture. | Modern Furniture Collection",
  description: "Explore chairs, sofas, lighting, and furniture for every room.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KQSTRSNK" />
        <script id="gtm-data-layer" dangerouslySetInnerHTML={{ __html: `
          window.dataLayer = window.dataLayer || [];
          function gtag() { dataLayer.push(arguments); }
          gtag('js', new Date());
        ` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
