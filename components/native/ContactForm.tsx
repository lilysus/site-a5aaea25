"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { formatMessage, type UiStrings } from "../../lib/ui-strings";

// The contact form every site carries: an optional name, the reply email, a
// topic picked with chips, and the message, posted to the site's own Worker,
// which stores it in D1. The status line reports whether it was stored.
export default function ContactForm({ ui }: { ui: UiStrings }): ReactNode {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState("");

  const topics: { id: string; label: string }[] = [
    { id: "billing", label: ui.formTopicBilling },
    { id: "bug", label: ui.formTopicBug },
    { id: "feature", label: ui.formTopicFeature },
    { id: "other", label: ui.formTopicOther },
  ];

  async function submit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const name = String(data.get("name") ?? "").trim();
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
        body: JSON.stringify({ email, message, name: name || undefined, topic: topic || undefined }),
      });
      if (!response.ok) throw new Error(`status_${response.status}`);
      setStatus(ui.formStored);
      form.reset();
      setTopic("");
    } catch {
      setStatus(ui.formFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form data-shipsite-contact className="contact-form" onSubmit={(event) => { void submit(event); }} noValidate>
      <div className="field">
        <label htmlFor="contact-name">{ui.formNameLabel}</label>
        <input id="contact-name" type="text" name="name" autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="contact-email">{ui.formEmailLabel}</label>
        <input id="contact-email" type="email" name="email" autoComplete="email" required />
      </div>
      <div className="field">
        <span className="topic-label" id="contact-topic-label">{ui.formTopicLabel}</span>
        <div className="topic-chips" role="group" aria-labelledby="contact-topic-label">
          {topics.map((one) => (
            <button
              key={one.id}
              type="button"
              className="topic-chip"
              aria-pressed={topic === one.id}
              onClick={() => setTopic((was) => (was === one.id ? "" : one.id))}
            >
              {one.label}
            </button>
          ))}
        </div>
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
