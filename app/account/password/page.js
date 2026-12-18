import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentCustomer } from "../../server/customer-auth";
import { PasswordForm } from "../settings-forms";

export const metadata = { title: "Change Password | Furniture." };
export const dynamic = "force-dynamic";

export default async function PasswordPage() {
  if (!(await currentCustomer())) redirect("/account/login");
  return (
    <main className="container customer-main">
      <Link href="/account" className="text-link inline-flex items-center"><ArrowLeft aria-hidden="true" /> My Account</Link>
      <div className="customer-page-title customer-detail-title"><h1>Change Password</h1></div>
      <section className="customer-card customer-password-card">
        <PasswordForm />
      </section>
    </main>
  );
}
