import { getProfile, opportunityType } from "./provider";
import type { Backlink, Db, Opportunity } from "./types";

export interface CompetitorStat {
  domain: string;
  backlinks: number;
  domains: number;
  avgDr: number;
  dofollowPct: number;
  gap: number; // referring domains they have that we don't
}

const uniq = <T,>(a: T[]) => [...new Set(a)];

export function mySummary(links: Backlink[]) {
  const live = links.filter((l) => l.status !== "lost");
  const domains = uniq(live.map((l) => l.sourceDomain));
  return {
    total: live.length,
    domains: domains.length,
    avgDr: live.length ? Math.round(live.reduce((s, l) => s + l.dr, 0) / live.length) : 0,
    dofollowPct: live.length ? Math.round((live.filter((l) => l.rel === "dofollow").length / live.length) * 100) : 0,
    newCount: links.filter((l) => l.status === "new").length,
    lostCount: links.filter((l) => l.status === "lost").length,
  };
}

export function competitorStats(db: Db): CompetitorStat[] {
  const mine = new Set(db.backlinks.filter((l) => l.status !== "lost").map((l) => l.sourceDomain));
  return db.competitors.map((c) => {
    const links = getProfile(c, true);
    const domains = uniq(links.map((l) => l.sourceDomain));
    return {
      domain: c,
      backlinks: links.length,
      domains: domains.length,
      avgDr: Math.round(links.reduce((s, l) => s + l.dr, 0) / Math.max(1, links.length)),
      dofollowPct: Math.round((links.filter((l) => l.rel === "dofollow").length / Math.max(1, links.length)) * 100),
      gap: domains.filter((d) => !mine.has(d)).length,
    };
  });
}

/** Link-gap opportunities: domains linking to competitors but not to us, scored. */
export function opportunities(db: Db): Opportunity[] {
  const mine = new Set(db.backlinks.filter((l) => l.status !== "lost").map((l) => l.sourceDomain));
  const map = new Map<string, { dr: number; cat: string; by: string[] }>();
  for (const c of db.competitors) {
    for (const l of getProfile(c, true)) {
      if (mine.has(l.sourceDomain)) continue;
      const e = map.get(l.sourceDomain) ?? { dr: l.dr, cat: l.category, by: [] };
      if (!e.by.includes(c)) e.by.push(c);
      map.set(l.sourceDomain, e);
    }
  }
  const total = Math.max(1, db.competitors.length);
  return [...map.entries()]
    .map(([domain, e]) => {
      const { type, tip } = opportunityType(e.cat);
      const score = Math.round(e.dr * 0.6 + (e.by.length / total) * 40);
      return {
        domain, dr: e.dr, category: e.cat, type, linksTo: e.by, score,
        reason: `${e.by.length} of ${total} competitor${total > 1 ? "s" : ""} already ${e.by.length > 1 ? "earn" : "earns"} a link here. ${tip}`,
      };
    })
    .sort((a, b) => b.score - a.score);
}
