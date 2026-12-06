"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";

type NavLink = { label: string; href: string };
type FooterGroup = { title: string; links: NavLink[] };
type ChromeConfig = SiteConfig & {
  nav?: NavLink[];
  footerGroups?: FooterGroup[];
  footerNote?: string | null;
};

function navOf(config: ChromeConfig): NavLink[] {
  const nav = config.nav;
  return Array.isArray(nav) ? nav : [];
}

function footerGroupsOf(config: ChromeConfig): FooterGroup[] {
  const groups = config.footerGroups;
  return Array.isArray(groups) ? groups : [];
}

function footerNote(config: ChromeConfig): string {
  const note = config.footerNote;
  return typeof note === "string" ? note : "";
}

function brandName(config: ChromeConfig): string {
  const brand = (config as { brand?: unknown }).brand;
  if (typeof brand === "string" && brand) return brand;
  if (typeof (config as { brandName?: unknown }).brandName === "string") {
    return (config as { brandName: string }).brandName;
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

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const { chrome } = uiStringsFor("en");
  const pathname = usePathname();
  const here = currentPath ?? pathname;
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
          {navOf(config).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={here === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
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
          {footerGroupsOf(config).map((group) => (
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
          &copy; {year} {brandName(config)} &middot; Last updated{" "}
          <time dateTime="2026-12-05">5 December 2026</time>
          {" "}&middot;{" "}Made with{" "}
          <a href="https://shipsite.ai">ShipSite.ai</a>
        </p>
      </div>
    </footer>
  );
}

export { Ring };
