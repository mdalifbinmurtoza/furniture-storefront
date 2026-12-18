import Link from "next/link";
import { unsubscribeNewsletter } from "../actions";

export const metadata = { title: "Newsletter | Furniture.", robots: { index: false, follow: false } };

export default async function NewsletterUnsubscribePage({ searchParams }) {
  const { token, done } = await searchParams;
  const canUnsubscribe = typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
  return (
    <main className="section container text-center">
      <h1 className="text-3xl font-bold">{done === "1" ? "You’re unsubscribed" : "Unsubscribe from the newsletter"}</h1>
      {done !== "1" && (canUnsubscribe ? (
        <form className="mt-5" action={unsubscribeNewsletter}>
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="pill green-pill">Unsubscribe</button>
        </form>
      ) : <p className="mt-4">Open the unsubscribe link in your newsletter email to continue.</p>)}
      <Link className="text-link mt-5 inline-block" href="/">Return to Furniture.</Link>
    </main>
  );
}
