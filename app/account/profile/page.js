import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentCustomer } from "../../server/customer-auth";
import { readCustomerProfile } from "../../server/customer-profile";
import { AddressForm, ProfileForm } from "../settings-forms";

export const metadata = { title: "Edit Profile | Furniture." };
export const dynamic = "force-dynamic";

const notices = {
  profile: "Your profile was updated.",
  address: "Delivery address saved.",
  "address-removed": "Saved delivery address removed.",
  password: "Your password was changed.",
};

export default async function ProfilePage({ searchParams }) {
  const customer = await currentCustomer();
  if (!customer) redirect("/account/login");
  const profile = await readCustomerProfile(customer.id);
  const { notice } = await searchParams;

  return (
    <main className="container customer-main">
      <Link href="/account" className="text-link inline-flex items-center"><ArrowLeft aria-hidden="true" /> My Account</Link>
      <div className="customer-page-title customer-detail-title"><h1>Edit Profile</h1></div>
      {typeof notice === "string" && Object.hasOwn(notices, notice) &&
        <p className="customer-settings-notice" role="status">{notices[notice]}</p>}
      <div className="customer-settings-grid">
        <section className="customer-card" aria-labelledby="profile-settings-heading">
          <h2 id="profile-settings-heading">Profile Details</h2>
          <ProfileForm key={JSON.stringify([profile.name, profile.email, profile.phone, profile.avatarVersion])} profile={profile} />
        </section>
        <section className="customer-card" id="delivery-address" aria-labelledby="address-settings-heading">
          <h2 id="address-settings-heading">Saved Delivery Address</h2>
          <p className="customer-settings-caption">Checkout uses this address for new orders. You can edit it before placing an order.</p>
          <AddressForm key={JSON.stringify(profile.address)} address={profile.address} />
        </section>
      </div>
    </main>
  );
}
