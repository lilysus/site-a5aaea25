"use client";

import { useState } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections, PageFaq } from "@/components/site/PageSections";
import RichText from "@/components/site/RichText";

/* Contact: a working form posting to the site's own Worker /api/contact,
   status line announced politely. */
export default function ContactPage({ content, config }: NativeRouteProps) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setStatus("Sending…");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: (new FormData(form).get("email") as string) ?? "",
          message: (new FormData(form).get("message") as string) ?? "",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      setStatus(
        res.ok && data.ok
          ? "Thank you — your message has been stored and we will reply by email."
          : "Sorry, the message could not be stored just now. Please try again."
      );
      if (res.ok && data.ok) form.reset();
    } catch {
      setStatus("Sorry, the message could not be stored just now. Please try again.");
    }
    setBusy(false);
  }

  return (
    <>
      <SiteHeader />
      <main id="main" className="page-shell page-shell--narrow">
        <div className="page-hero">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <RichText className="hero-line" text={content.heroText} />
          ) : null}
        </div>

        <section className="page-section" aria-label="Send a message">
          <form data-shipsite-contact onSubmit={onSubmit} className="contact-form">
            <div className="field">
              <label htmlFor="contact-email">Your email</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@school.edu"
              />
            </div>
            <div className="field">
              <label htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={6}
                placeholder="What can we help with?"
              />
            </div>
            <button className="btn btn--primary" type="submit" disabled={busy} aria-busy={busy}>
              {busy ? "Sending…" : "Send message"}
            </button>
            <p data-shipsite-status role="status" aria-live="polite" className="contact-status">
              {status}
            </p>
          </form>
        </section>

        <PageSections sections={content.sections} />
        <PageFaq faq={content.faq ?? []} />
      </main>
      <SiteFooter />
    </>
  );
}
