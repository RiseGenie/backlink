import { readDb, writeDb } from "./store";
import { demoProfile } from "./demo";
import { fetchBacklinks, fetchRefDomains, hasDataForSeo, inferCategory } from "./dataforseo";
import { hasGraph, refsFor } from "./free/graphstore";
import { hasMajestic, majesticDr } from "./free/majestic";
import type { Backlink, RefDomain } from "./types";

/** live = DataForSEO (paid) · free = open data (Common Crawl graph + Majestic Million + CSV exports) · demo = sample data */
export type Mode = "live" | "free" | "demo";
export const dataMode = (): Mode => (hasDataForSeo() ? "live" : hasGraph() || hasMajestic() ? "free" : "demo");
const TTL = 24 * 3600 * 1000; // cache paid API responses for 24h

async function cached<T>(key: string, fn: () => Promise<T>, force = false): Promise<T> {
  const db = await readDb();
  const hit = db.cache[key];
  if (!force && hit && Date.now() - +new Date(hit.at) < TTL) return hit.data as T;
  const data = await fn();
  const fresh = await readDb(); // re-read: fn may take a while
  fresh.cache[key] = { at: new Date().toISOString(), data };
  await writeDb(fresh);
  return data;
}

/** Per-link data for your own site. In free mode there is no free crawler index: links come from CSV import / manual tracking. */
export async function getBacklinks(domain: string, force = false): Promise<Backlink[]> {
  const mode = dataMode();
  if (mode === "live") return cached(`bl:${domain}`, () => fetchBacklinks(domain), force);
  return mode === "free" ? [] : demoProfile(domain);
}

export async function getRefDomains(domain: string): Promise<RefDomain[]> {
  const mode = dataMode();
  if (mode === "live") return cached(`rd:${domain}`, () => fetchRefDomains(domain));
  if (mode === "free") {
    const refs = refsFor(domain);
    if (!refs) throw new Error(`No open-data referring domains for ${domain} yet. Run \`npm run cc:extract\` including it, or paste a list.`);
    return refs.map((d) => ({ domain: d, dr: majesticDr(d), category: inferCategory(d), backlinks: 1 }));
  }
  const m = new Map<string, RefDomain>();
  for (const l of demoProfile(domain, true)) m.set(l.sourceDomain, { domain: l.sourceDomain, dr: l.dr, category: l.category, backlinks: 1 });
  return [...m.values()];
}
