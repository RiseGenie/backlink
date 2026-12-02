"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { I } from "./Icons";

const NAV = [
  { href: "/", label: "Dashboard", icon: I.dash },
  { href: "/backlinks", label: "Backlinks", icon: I.link },
  { href: "/competitors", label: "Competitors", icon: I.users },
  { href: "/opportunities", label: "Opportunities", icon: I.spark },
];

export function Shell({ site, mode, children }: { site: string | null; mode: "live" | "free" | "demo"; children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <div className="logo">{I.link}</div>
          <div>RiseGenie<small>BACKLINK MONITOR</small></div>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={path === n.href ? "on" : ""}>{n.icon}{n.label}</Link>
          ))}
        </nav>
        <div className="side-foot">
          <b>{site ?? "No site yet"}</b>
          {site ? "Monitoring this domain" : "Add your domain on the dashboard"}
          <div style={{ marginTop: 8, color: mode === "demo" ? "var(--gold)" : "#7ef0b0", fontWeight: 700 }}>● {mode === "live" ? "Live data · DataForSEO" : mode === "free" ? "Free open data · Common Crawl" : "Demo data · see README"}</div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
