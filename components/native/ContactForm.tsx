"use client";
import { useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

export default function ContactForm() {
  const s = uiStringsFor("en").contact;
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setStatus(s.stored);
        setMessage("");
      } else {
        setStatus(data.error === "invalid_email" ? s.invalidEmail : s.error);
      }
    } catch {
      setStatus(s.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ct-form" data-shipsite-contact onSubmit={submit}>
      <label className="ct-label" htmlFor="cf-email">{s.emailLabel}</label>
      <input id="cf-email" className="field" type="email" name="email" required autoComplete="email"
        value={email} onChange={(e) => setEmail(e.target.value)} placeholder={s.emailPlaceholder} />
      <label className="ct-label" htmlFor="cf-message">{s.messageLabel}</label>
      <textarea id="cf-message" className="field" name="message" required rows={6}
        value={message} onChange={(e) => setMessage(e.target.value)} placeholder={s.messagePlaceholder} />
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>{s.send}</button>
      <p className="ct-statusline" data-shipsite-status role="status" aria-live="polite">{status ?? ""}</p>
    </form>
  );
}
