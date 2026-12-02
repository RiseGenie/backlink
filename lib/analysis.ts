import { opportunityType } from "./demo";
import { getRefDomains } from "./providers";
import type { Backlink, Db, Opportunity, RefDomain } from "./types";

export interface CompetitorStat {
  domain: string; backlinks: number; domains: number; avgDr: number; gap: number; error?: string;
}

export function mySummary(links: Backlink[]) {
  const live = links.filter((l) => l.status !== "lost");
  return {
    total: live.length,
    domains: new Set(live.map((l) => l.sourceDomain)).size,
    avgDr: live.length ? Math.round(live.reduce((s, l) => s + l.dr, 0) / live.length) : 0,
    dofollowPct: live.length ? Math.round((live.filter((l) => l.rel === "dofollow").length / live.length) * 100) : 0,
    newCount: links.filter((l) => l.status === "new").length,
    lostCount: links.filter((l) => l.status === "lost").length,
  };
}

/** Loads every competitor's referring domains once; failures are reported per competitor, not thrown. */
export async function loadCompetitors(db: Db) {
  return Promise.all(db.competitors.map(async (c) => {
    try { return { domain: c, refs: await getRefDomains(c) as RefDomain[], error: undefined as string | undefined }; }
    catch (e) { return { domain: c, refs: [] as RefDomain[], error: e instanceof Error ? e.message : "Failed" }; }
  }));
}
type Loaded = Awaited<ReturnType<typeof loadCompetitors>>;

const mine = (db: Db) => new Set(db.backlinks.filter((l) => l.status !== "lost").map((l) => l.sourceDomain));

export function competitorStats(db: Db, loaded: Loaded): CompetitorStat[] {
  const m = mine(db);
  return loaded.map(({ domain, refs, error }) => ({
    domain, error, domains: refs.length,
    backlinks: refs.reduce((s, r) => s + r.backlinks, 0),
    avgDr: refs.length ? Math.round(refs.reduce((s, r) => s + r.dr, 0) / refs.length) : 0,
    gap: refs.filter((r) => !m.has(r.domain)).length,
  }));
}

/** Link-gap opportunities: domains linking to competitors but not to us, scored. */
export function opportunities(db: Db, loaded: Loaded): Opportunity[] {
  const m = mine(db);
  const map = new Map<string, { dr: number; cat: string; by: string[] }>();
  for (const { domain: c, refs } of loaded) for (const r of refs) {
    if (m.has(r.domain)) continue;
    const e = map.get(r.domain) ?? { dr: r.dr, cat: r.category, by: [] };
    if (!e.by.includes(c)) e.by.push(c);
    map.set(r.domain, e);
  }
  const total = Math.max(1, loaded.filter((l) => !l.error).length);
  return [...map.entries()].map(([domain, e]) => {
    const { type, tip } = opportunityType(e.cat);
    return {
      domain, dr: e.dr, category: e.cat, type, linksTo: e.by,
      score: Math.round(e.dr * 0.6 + (e.by.length / total) * 40),
      reason: `${e.by.length} of ${total} competitor${total > 1 ? "s" : ""} already ${e.by.length > 1 ? "earn" : "earns"} a link here. ${tip}`,
    };
  }).sort((a, b) => b.score - a.score);
}
