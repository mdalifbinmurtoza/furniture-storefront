import CustomerAuthPage from "../auth-page";

export const metadata = { title: "Sign In | Furniture." };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }) {
  return <CustomerAuthPage returnTo={(await searchParams).returnTo} />;
}
