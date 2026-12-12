"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import type { UiStrings } from "../../lib/ui-strings";

export type PlanItem = {
  title: string;
  price?: string;
  unit?: string;
  terms?: string;
  popular?: boolean;
  body?: string;
};

// The pricing page's plan cards. The billing toggle switches which Teacher
// card shows (yearly by default, the contract's default billing); both stay
// in the HTML, one hidden, so either set is reachable. Every paid card's call
// to action goes straight to that tier's own checkout, never to a pricing
// page, and the school plan quotes by email on the contact page.
export default function PricingCards({ items, ui }: { items: PlanItem[]; ui: UiStrings }): ReactNode {
  const [billing, setBilling] = useState<"year" | "month">("year");
  const free = items.find((item) => item.title === "Free");
  const monthly = items.find((item) => item.title === "Teacher — monthly");
  const yearly = items.find((item) => item.title === "Teacher — yearly");
  const school = items.find((item) => item.title === "School");

  return (
    <div className="plans-block">
      <div className="billing-toggle" role="group" aria-label={ui.planBillingLegend}>
        <button type="button" aria-pressed={billing === "month"} onClick={() => setBilling("month")}>
          {ui.planBillingMonth}
        </button>
        <button type="button" aria-pressed={billing === "year"} onClick={() => setBilling("year")}>
          {ui.planBillingYear}
          <span className="toggle-save">{ui.planSave}</span>
        </button>
      </div>
      <div className="plan-grid">
        {free ? (
          <article className="plan-card">
            <h3>{free.title}</h3>
            <p className="price-figure">
              <span className="price-amount">{free.price}</span>
              <span className="price-unit">{free.unit}</span>
            </p>
            <p className="price-terms">{free.terms}</p>
            <p className="plan-body">{free.body}</p>
            <a className="btn btn-secondary plan-cta" href="/">{ui.planCtaFree}</a>
          </article>
        ) : null}
        {monthly ? (
          <article className="plan-card" hidden={billing !== "month"}>
            <h3>{monthly.title}</h3>
            <p className="price-figure">
              <span className="price-amount">{monthly.price}</span>
              <span className="price-unit">{monthly.unit}</span>
            </p>
            <p className="price-terms">{monthly.terms}</p>
            <p className="plan-body">{monthly.body}</p>
            <a
              className="btn btn-primary plan-cta"
              href="/api/pay/checkout?plan=teacher"
              data-shipsite-checkout
              data-product="teacher"
            >
              {ui.planCtaTeacher}
            </a>
          </article>
        ) : null}
        {yearly ? (
          <article className="plan-card popular" hidden={billing !== "year"}>
            <span className="popular-badge">{ui.planPopular}</span>
            <h3>{yearly.title}</h3>
            <p className="price-figure">
              <span className="price-amount">{yearly.price}</span>
              <span className="price-unit">{yearly.unit}</span>
            </p>
            <p className="price-terms">{yearly.terms}</p>
            <p className="plan-body">{yearly.body}</p>
            <a
              className="btn btn-primary plan-cta"
              href="/api/pay/checkout?plan=teacher-annual"
              data-shipsite-checkout
              data-product="teacher-annual"
            >
              {ui.planCtaTeacher}
            </a>
          </article>
        ) : null}
      </div>
      {school ? (
        <div className="school-strip">
          <div>
            <h3>{school.title}</h3>
            <p>{school.body}</p>
          </div>
          <a className="btn btn-secondary" href="/contact/">{ui.planCtaSchool}</a>
        </div>
      ) : null}
    </div>
  );
}
