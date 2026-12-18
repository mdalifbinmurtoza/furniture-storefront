"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { sendNextNewsletterEmail, startNewsletterCampaign } from "./newsletter-actions";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const remaining = ({ total, sent, failed, skipped }) => total - sent - failed - skipped;

export default function Subscribers({ subscribers, lastCampaign }) {
  const [audience, setAudience] = useState("selected");
  const [selected, setSelected] = useState([]);
  const [campaign, setCampaign] = useState(lastCampaign);
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const draftId = useRef(null);
  const campaignId = campaign?.id;
  const pending = campaign ? remaining(campaign) : 0;
  const recipientCount = audience === "all" ? subscribers.length : selected.length;

  useEffect(() => {
    if (!sending || !campaignId) return;
    let active = true;
    let timer;

    async function sendNext() {
      try {
        const result = await sendNextNewsletterEmail(campaignId);
        if (!active) return;
        if (result.error) {
          setError(result.error);
          setSending(false);
          return;
        }
        setCampaign(result.campaign);
        if (remaining(result.campaign) === 0) setSending(false);
        else timer = setTimeout(sendNext, result.waiting ? 1500 : 250);
      } catch {
        if (!active) return;
        setError("Sending paused. Resume to continue with the unsent recipients.");
        setSending(false);
      }
    }

    timer = setTimeout(sendNext, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [sending, campaignId]);

  async function onSend(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setError("");
    setStarting(true);
    try {
      draftId.current ||= crypto.randomUUID();
      const result = await startNewsletterCampaign(draftId.current, audience, form);
      if (result.error) {
        setError(result.error);
        draftId.current = null;
        return;
      }
      draftId.current = null;
      setCampaign(result.campaign);
      if (result.alreadySending) {
        setError("Another newsletter is in progress. Resume it before starting a new one.");
        return;
      }
      element.reset();
      setAudience("selected");
      setSelected([]);
      setSending(remaining(result.campaign) > 0);
    } catch {
      setError("Couldn’t start sending. Try again.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <form onSubmit={onSend} className="admin-newsletter-form">
      <section className="admin-card admin-table-card">
        <div className="admin-table-toolbar"><h2>Newsletter Subscribers</h2><span>{subscribers.length} subscribed</span></div>
        <div className="admin-table-scroll">
          <table>
            <thead><tr><th scope="col">Select</th><th scope="col">Email address</th><th scope="col">Subscribed on</th></tr></thead>
            <tbody>
              {subscribers.map(({ email, subscribed_at: date }) => (
                <tr key={email}>
                  <td><input type="checkbox" name="emails" value={email} aria-label={`Select ${email}`}
                    checked={audience === "all" || selected.includes(email)} disabled={starting || sending || pending > 0 || audience === "all"}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setSelected((current) => checked ? [...current, email] : current.filter((value) => value !== email));
                    }} /></td>
                  <td>{email}</td><td><time dateTime={date}>{dateFormat.format(new Date(date))}</time></td>
                </tr>
              ))}
              {!subscribers.length && <tr><td className="admin-empty" colSpan={3}>No newsletter subscribers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-card admin-newsletter-compose">
        <h2>Send a Newsletter</h2>
        <fieldset className="admin-newsletter-audience" disabled={starting || sending || pending > 0}>
          <legend>Send to</legend>
          <label><input type="radio" name="audience" checked={audience === "selected"} onChange={() => setAudience("selected")} /> Selected subscribers</label>
          <label><input type="radio" name="audience" checked={audience === "all"} onChange={() => setAudience("all")} /> All subscribers</label>
        </fieldset>
        <label className="admin-newsletter-field">Subject<input name="subject" maxLength={160} required disabled={starting || sending || pending > 0} /></label>
        <label className="admin-newsletter-field">Message<textarea name="message" rows={6} maxLength={6000} required disabled={starting || sending || pending > 0} /></label>
        {error && <p role="alert" className="admin-error">{error}</p>}
        {campaign && <div role="status" className="admin-newsletter-progress">
          <strong>{campaign.subject}</strong>
          <progress value={campaign.total - pending} max={campaign.total} aria-label="Newsletter sending progress" />
          <p>{campaign.sent} of {campaign.total} sent · {campaign.failed} failed · {campaign.skipped} skipped</p>
          {sending && <p>Keep this tab open while sending.</p>}
          {!sending && pending > 0 && <p>{pending} remaining. Resume sending when you’re ready.</p>}
          {campaign.failed > 0 && <p>Failed or unconfirmed deliveries are recorded and will not be retried automatically.</p>}
        </div>}
        {pending > 0 ? (
          <button type="button" className="admin-button admin-primary" disabled={sending}
            onClick={() => { setError(""); setSending(true); }}>{sending ? "Sending…" : "Resume sending"}</button>
        ) : (
          <button type="submit" className="admin-button admin-primary" disabled={!recipientCount || starting || sending}>
            <Send aria-hidden="true" /> {starting ? "Starting…" : `Send to ${recipientCount} ${recipientCount === 1 ? "subscriber" : "subscribers"}`}
          </button>
        )}
      </section>
    </form>
  );
}
