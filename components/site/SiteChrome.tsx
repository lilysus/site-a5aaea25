"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/site-config";

const NAV = [
  { label: "Fullscreen", href: "/fullscreen/" },
  { label: "5-Minute Timer", href: "/5-minute-timer/" },
  { label: "Exam Timer", href: "/exam-timer/" },
  { label: "Sensory Timer", href: "/sensory-timer/" },
  { label: "Pricing", href: "/pricing/" },
];

function normalize(href: string, pathname: string) {
  const a = href.replace(/\/+$/, "") || "/";
  const b = pathname.replace(/\/+$/, "") || "/";
  return a === b;
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const nav = NAV.length ? NAV : siteConfig.nav;
  return (
    <header className="site">
      <a className="skip-link" href="#main">Skip to the timer</a>
      <div className="wrap bar">
        <Link className="brand" href="/">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d="M32 11 A21 21 0 1 0 53 32" fill="none" stroke="#FFB347" strokeWidth="8" strokeLinecap="round" />
            <circle cx="32" cy="32" r="5" fill="#F4F8FC" />
          </svg>
          Classroom Timer
        </Link>
        <nav className="primary" aria-label="Primary">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={normalize(item.href, pathname) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const groups = siteConfig.footerGroups ?? [];
  return (
    <footer className="site">
      <div className="wrap">
        <div className="cols">
          {groups.map((group) => (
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
        <p>{siteConfig.footerNote}</p>
      </div>
    </footer>
  );
}
