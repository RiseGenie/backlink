import { readDb, writeDb } from "./store";
import { demoProfile } from "./demo";
import { fetchBacklinks, fetchRefDomains, hasDataForSeo } from "./dataforseo";
import type { Backlink, RefDomain } from "./types";

export const dataMode = () => (hasDataForSeo() ? "live" : "demo") as "live" | "demo";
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

export async function getBacklinks(domain: string, force = false): Promise<Backlink[]> {
  return dataMode() === "live" ? cached(`bl:${domain}`, () => fetchBacklinks(domain), force) : demoProfile(domain);
}

export async function getRefDomains(domain: string): Promise<RefDomain[]> {
  if (dataMode() === "live") return cached(`rd:${domain}`, () => fetchRefDomains(domain));
  const m = new Map<string, RefDomain>();
  for (const l of demoProfile(domain, true)) m.set(l.sourceDomain, { domain: l.sourceDomain, dr: l.dr, category: l.category, backlinks: 1 });
  return [...m.values()];
}
