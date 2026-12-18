import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "../server/customer-auth";
import { Photo } from "../store-ui";
import CustomerAuthForm from "./auth-form";
import { customerAuthHref, customerDestination } from "./return-to";

export default async function CustomerAuthPage({ register = false, returnTo: rawReturn }) {
  const returnTo = customerDestination(rawReturn);
  if (await currentCustomer()) redirect(returnTo);

  return (
    <main className="container customer-auth">
      <div className="customer-auth-card">
        <h1>{register ? "Create Account" : "Sign In"}</h1>
        <p>{register ? "Create an account to keep track of your orders." : "Sign in to view your orders and delivery status."}</p>
        <CustomerAuthForm register={register} returnTo={returnTo} />
        <p className="customer-auth-switch">
          {register ? "Already have an account?" : "New to Furniture?"}{" "}
          <Link href={customerAuthHref(register ? "/account/login" : "/account/register", returnTo)}>
            {register ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
      <div className="customer-auth-photo"><Photo name="social-3" alt="" priority /></div>
    </main>
  );
}
