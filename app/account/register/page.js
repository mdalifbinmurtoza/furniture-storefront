import CustomerAuthPage from "../auth-page";

export const metadata = { title: "Create Account | Furniture." };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }) {
  return <CustomerAuthPage register returnTo={(await searchParams).returnTo} />;
}
