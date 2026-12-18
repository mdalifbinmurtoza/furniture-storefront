import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "./account.css";

export const metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }) {
  return (
    <div className="customer-area">
      <header className="checkout-header">
        <div className="container flex items-center justify-between">
          <Link className="brand inline-flex items-center" href="/"><span>F</span>Furniture<b>.</b></Link>
          <Link className="text-link inline-flex items-center" href="/#products"><ArrowLeft aria-hidden="true" /> Continue Shopping</Link>
        </div>
      </header>
      {children}
    </div>
  );
}
