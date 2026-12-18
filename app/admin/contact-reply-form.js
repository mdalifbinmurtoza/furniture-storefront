"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Send } from "lucide-react";
import { replyToContactMessage } from "./contact-actions";

export default function ContactReplyForm({ messageId, email, initialSubject }) {
  const router = useRouter();
  const requestId = useRef(null);
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);

  async function send(event) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    requestId.current ||= crypto.randomUUID();
    setResult(null);
    setPending(true);
    try {
      const response = await replyToContactMessage(messageId, requestId.current, form);
      setResult(response);
      if (response.success) {
        setOpen(false);
        setBody("");
        setSubject(initialSubject);
      }
      if (!response.pending) requestId.current = null;
      router.refresh();
    } catch {
      setResult({ error: "Delivery is unconfirmed. Try again to check this reply request." });
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="admin-contact-reply">
      {!open ? <button type="button" className="admin-button admin-primary" onClick={() => { setResult(null); setOpen(true); }}><Mail aria-hidden="true" /> Reply by email</button> : (
        <form className="admin-contact-compose" onSubmit={send}>
          <p><strong>To</strong> {email}</p>
          <fieldset disabled={pending}>
            <label>Subject<input name="subject" maxLength={160} required value={subject} onChange={(event) => setSubject(event.target.value)} /></label>
            <label>Reply message<textarea name="body" rows={5} maxLength={6000} required value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write your reply…" /></label>
            <p className="admin-reply-note">Your reply will include a greeting and the Furniture. team signature.</p>
            <div className="admin-editor-actions">
              <button type="submit" className="admin-button admin-primary" disabled={pending}><Send aria-hidden="true" /> {pending ? "Sending…" : "Send reply"}</button>
              <button type="button" className="admin-button" onClick={() => { setOpen(false); setResult(null); }}>Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {result?.success && <p className="admin-reply-success" role="status">{result.success}</p>}
      {result?.error && <p className="admin-error" role="alert">{result.error}</p>}
    </div>
  );
}
