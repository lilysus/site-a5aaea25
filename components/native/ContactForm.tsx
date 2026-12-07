"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { formatMessage, type UiStrings } from "../../lib/ui-strings";

// The contact form every site carries: message + reply email, posted to the
// site's own Worker, which stores it in D1. The status line reports whether
// the message was stored.
export default function ContactForm({ ui }: { ui: UiStrings }): ReactNode {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email || !message || !email.includes("@")) {
      setStatus(ui.formInvalid);
      return;
    }
    setBusy(true);
    setStatus(ui.formSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message }),
      });
      if (!response.ok) throw new Error(`status_${response.status}`);
      setStatus(ui.formStored);
      form.reset();
    } catch {
      setStatus(ui.formFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form data-shipsite-contact className="contact-form" onSubmit={(event) => { void submit(event); }} noValidate>
      <div className="field">
        <label htmlFor="contact-email">{ui.formEmailLabel}</label>
        <input id="contact-email" type="email" name="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="contact-message">{ui.formMessageLabel}</label>
        <textarea id="contact-message" name="message" rows={6} required />
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
        {busy ? ui.formSending : ui.formSend}
      </button>
      <p data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}
