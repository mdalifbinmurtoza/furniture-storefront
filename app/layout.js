import "@fontsource-variable/manrope";
import "./globals.css";
import SignUpTracker from "./account/sign-up-tracker";
import PageViewTracker from "./page-view-tracker";

export const metadata = {
  title: "Furniture. | Modern Furniture Collection",
  description: "Explore chairs, sofas, lighting, and furniture for every room.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script id="stape-gtm-loader" dangerouslySetInnerHTML={{ __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src="https://ynazppww.in.stape.io/1wlynazppww.js?"+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','bpisi=HhNNNy4sQzImJCQiKS8lXwFKQl5L');` }} />
      </head>
      <body>
        <noscript><iframe src="https://ynazppww.in.stape.io/ns.html?id=GTM-KQSTRSNK" height="0" width="0" style={{ display: "none", visibility: "hidden" }} /></noscript>
        <SignUpTracker />
        <PageViewTracker />
        {children}
      </body>
    </html>
  );
}
