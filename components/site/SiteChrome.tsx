"use client";

import { usePathname } from "next/navigation";

import type { ReactNode } from "react";

import { uiStringsFor } from "../../lib/ui-strings";
import { resolveHref } from "../../lib/content";
import type { SiteConfig } from "../../lib/site-config";

// The site's shared chrome: the header (brand mark, grouped nav, the one
// main action on the far right) and the footer (the config's link groups
// and its smallprint). Every top-level page renders both.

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

function NavLink({ link, currentPath }: { link: { label: string; href: string }; currentPath?: string }) {
  const href = hrefOf(link);
  const current = isCurrent(href, currentPath);
  return (
    <a href={href} aria-current={current ? "page" : undefined}>
      {link.label}
    </a>
  );
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const path = pathname ?? currentPath;
  const navLinks = [
    ...config.nav,
    ...(config.navGroups ?? []).flatMap((group) => group.items),
  ];
  return (
    <header className="site-header">
      <div className="ss-container bar">
        <a className="brand" href={resolveHref("/", [])}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.brandLogo ?? undefined} alt="" width={30} height={30} />
          <span>{ui.brandName}</span>
        </a>
        <nav className="site-nav" aria-label={ui.mainNav}>
          {navLinks.map((link, index) => (
            <NavLink key={`${link.href}-${index}`} link={link} currentPath={path} />
          ))}
        </nav>
        <details className="phone-menu-wrap" style={{ marginLeft: "auto" }}>
          <summary className="btn btn-secondary menu-toggle" aria-label={ui.openMenu}>
            {ui.openMenu}
          </summary>
          <nav className="phone-menu" aria-label={ui.mainNav}>
            {navLinks.map((link, index) => (
              <NavLink key={`m-${link.href}-${index}`} link={link} currentPath={path} />
            ))}
          </nav>
        </details>
        <a className="btn btn-primary header-cta" href={resolveHref("/fullscreen/", [])}>
          {ui.fullscreen}
        </a>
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
