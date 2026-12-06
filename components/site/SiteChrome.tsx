import {AccountArea} from "@/components/AccountArea";
import Link from "next/link";
import type { SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";

type NavLink = { label: string; href: string };

function navLinks(config: SiteConfig): NavLink[] {
  const nav = (config as unknown as { nav?: unknown }).nav;
  if (Array.isArray(nav)) return nav as NavLink[];
  return [];
}

function footerGroups(config: SiteConfig): { title: string; links: NavLink[] }[] {
  const groups = (config as unknown as { footerGroups?: unknown }).footerGroups;
  if (Array.isArray(groups)) return groups as { title: string; links: NavLink[] }[];
  return [];
}

function footerNote(config: SiteConfig): string {
  const note = (config as unknown as { footerNote?: unknown }).footerNote;
  return typeof note === "string" ? note : "";
}

function brandName(config: SiteConfig): string {
  const brand = (config as unknown as { brand?: unknown; brandName?: unknown }).brand;
  if (typeof brand === "string" && brand) return brand;
  if (typeof (config as { brandName?: unknown }).brandName === "string") {
    return (config as unknown as { brandName: string }).brandName;
  }
  return "Classroom Timer";
}

function Ring({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="10.5" fill="none" stroke="#2b3860" strokeWidth="3" />
      <circle
        cx="13"
        cy="13"
        r="10.5"
        fill="none"
        stroke="#ffc94d"
        strokeWidth="3"
        strokeDasharray="49.5"
        strokeDashoffset="14"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SiteHeader({ config, current }: { config: SiteConfig; current?: string }) {
  const { chrome } = uiStringsFor("en");
  return (
    <header className="ct-header">
      <a className="ct-skip" href="#main">
        {chrome.skipToContent}
      </a>
      <div className="ct-container ct-header-inner">
        <Link className="ct-brand" href="/">
          <img className="ct-brandmark" src={config.brandLogo || "/brand/logo.svg"} width="28" height="28" alt="" />
          {brandName(config)}
        </Link>
        <nav className="ct-nav" aria-label="Main">
          {navLinks(config).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ct-header-cta">
          <AccountArea />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const year = new Date().getFullYear();
  return (
    <footer className="ct-footer">
      <div className="ct-container">
        <div className="ct-footer-inner">
          <div>
            <Link className="ct-brand" href="/">
              <img className="ct-brandmark" src={config.brandLogo || "/brand/logo.svg"} width="28" height="28" alt="" />
              {brandName(config)}
            </Link>
            <p className="ct-smallprint" style={{ border: "none", padding: "14px 0 0", maxWidth: "34ch" }}>
              {footerNote(config) ||
                "A free fullscreen countdown timer for classrooms, projectors and whiteboards."}
            </p>
          </div>
          {footerGroups(config).map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="ct-smallprint">
          &copy; {year} {brandName(config)}
        </p>
      </div>
    </footer>
  );
}
