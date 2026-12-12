"use client";

import { usePathname } from "next/navigation";

import type { ReactNode } from "react";

import { uiStringsFor } from "../../lib/ui-strings";
import { resolveHref } from "../../lib/content";
import type { SiteConfig } from "../../lib/site-config";

// The site's shared chrome: the header (brand mark, the comp's four nav
// links) and the footer (the config's link groups and its smallprint).
// The free product has no account surface: sign-in exists only at the
// presets-save moment, which the free tool does not render, so the header
// carries no account area (the comp's header draws none either).

const ui = uiStringsFor("en");

function hrefOf(link: { href: string }): string {
  return resolveHref(link.href, []);
}

function isCurrent(href: string, currentPath: string | undefined): boolean {
  if (!currentPath) return false;
  const a = href.endsWith("/") ? href : `${href}/`;
  const b = currentPath.endsWith("/") ? currentPath : `${currentPath}/`;
  return a === b;
}

function NavLink({ link, currentPath, accent }: { link: { label: string; href: string }; currentPath?: string; accent?: boolean }) {
  const href = hrefOf(link);
  const current = isCurrent(href, currentPath);
  return (
    <a href={href} className={accent ? "nav-pricing" : undefined} aria-current={current ? "page" : undefined}>
      {link.label}
    </a>
  );
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const path = pathname ?? currentPath;
  // Desktop: the guides group then Pricing, exactly the comp's four links
  // (the brand mark is the way home). The phone menu keeps every page.
  const navLinks = [
    ...(config.navGroups ?? []).flatMap((group) => group.items),
    ...config.nav.filter((link) => link.href !== "/"),
  ];
  const allLinks = [...config.nav, ...(config.navGroups ?? []).flatMap((group) => group.items)];
  return (
    <header className="site-header">
      <div className="ss-container bar">
        <a className="brand" href={resolveHref("/", [])}>
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.brandLogo} alt="" width={30} height={30} />
          ) : (
            <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="31" r="22" fill="none" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round" strokeDasharray="104 138" transform="rotate(-90 32 31)" />
              <circle cx="32" cy="31" r="7" fill="var(--text)" />
              <rect x="30.5" y="9" width="3" height="10" rx="1.5" fill="var(--text)" />
            </svg>
          )}
          <span>{ui.brandName}</span>
        </a>
        <nav className="site-nav" aria-label={ui.mainNav}>
          {navLinks.map((link, index) => (
            <NavLink key={`${link.href}-${index}`} link={link} currentPath={path} accent={link.href === "/pricing/"} />
          ))}
        </nav>
        <details className="phone-menu-wrap">
          <summary className="btn btn-secondary menu-toggle" aria-label={ui.openMenu}>
            {ui.openMenu}
          </summary>
          <nav className="phone-menu" aria-label={ui.mainNav}>
            {allLinks.map((link, index) => (
              <NavLink key={`m-${link.href}-${index}`} link={link} currentPath={path} />
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="site-footer">
      <div className="ss-container" style={{ display: "grid", gap: "var(--space-group)" }}>
        <div className="footer-grid">
          {(config.footerGroups ?? []).map((group) => (
            <div key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={hrefOf(link)}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {config.footerNote ? <p className="footer-note">{config.footerNote}</p> : null}
      </div>
    </footer>
  );
}

/** The skip link every page carries, pointing at the page's main content. */
export function SkipLink(): ReactNode {
  return (
    <a className="skip-link" href="#main">
      {ui.skipToContent}
    </a>
  );
}
