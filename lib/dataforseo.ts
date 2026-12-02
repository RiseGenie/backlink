/**
 * DataForSEO Backlinks API client. Docs: https://docs.dataforseo.com/v3/backlinks/overview/
 * Credentials come from env (never the browser): DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD
 * (the API login/password from app.dataforseo.com/api-access, not your account password).
 * Requires the Backlinks API subscription on your DataForSEO account.
 */
import type { Backlink, RefDomain } from "./types";

const BASE = process.env.DATAFORSEO_BASE ?? "https://api.dataforseo.com/v3"; // override only for tests
export const hasDataForSeo = () => !!(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD);

async function post<T>(path: string, body: unknown): Promise<T[]> {
  const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: JSON.stringify([body]),
  });
  if (res.status === 401) throw new Error("DataForSEO rejected the login/password (use the API credentials from app.dataforseo.com/api-access)");
  if (!res.ok) throw new Error(`DataForSEO HTTP ${res.status}`);
  const j = await res.json();
  const task = j.tasks?.[0];
  if (!task || task.status_code !== 20000) throw new Error(`DataForSEO: ${task?.status_message ?? j.status_message ?? "unknown error"} (${task?.status_code ?? j.status_code})`);
  return (task.result?.[0]?.items ?? []) as T[];
}

// DataForSEO rank is 0-1000; scale to the familiar 0-100.
const toDr = (rank?: number | null) => Math.max(0, Math.min(100, Math.round((rank ?? 0) / 10)));
const host = (d: string) => d.replace(/^www\./, "");

/** Category is not provided by the API; infer a rough one from the domain so outreach types still work. */
export function inferCategory(domain: string): string {
  const d = domain.toLowerCase();
  if (/\.(edu|ac\.[a-z]{2})$/.test(d) || /\.edu\./.test(d)) return "Education";
  if (/((^|[.-])news([.-]|$)|times|herald|tribune|magazine|journal|press|forbes|techcrunch|inc\.com|entrepreneur)/.test(d)) return "News & Media";
  if (/(directory|clutch|g2|capterra|trustpilot|crunchbase|yelp|listing|review|goodfirms|sortlist|producthunt)/.test(d)) return "Directory";
  if (/(reddit|quora|medium|dev\.to|hashnode|forum|community|stackexchange|indiehackers|discuss)/.test(d)) return "Community";
  if (/(podcast|buzzsprout|listennotes|podchaser|anchor\.fm|spotify)/.test(d)) return "Podcast";
  if (/(resource|tools|list|guide|learn)/.test(d)) return "Resource Page";
  if (/(blog|seo|marketing|growth|content|agency|digital)/.test(d)) return "Marketing Blog";
  return "Other";
}

interface DfsBacklink {
  domain_from: string; url_from: string; url_to: string; anchor: string | null; dofollow: boolean;
  first_seen: string | null; last_seen: string | null; is_new: boolean; is_lost: boolean;
  domain_from_rank: number | null; rank: number | null;
}

export async function fetchBacklinks(domain: string, limit = 200): Promise<Backlink[]> {
  const items = await post<DfsBacklink>("/backlinks/backlinks/live", {
    target: domain, mode: "as_is", limit, order_by: ["domain_from_rank,desc"],
    backlinks_status_type: "all", include_subdomains: true, exclude_internal_backlinks: true,
  });
  const now = new Date().toISOString();
  return items.map((b, i) => ({
    id: `api-${i}-${Buffer.from(b.url_from).toString("base64url").slice(0, 16)}`,
    sourceUrl: b.url_from, sourceDomain: host(b.domain_from), targetUrl: b.url_to,
    anchor: b.anchor ?? "", rel: b.dofollow ? "dofollow" : "nofollow",
    dr: toDr(b.domain_from_rank ?? b.rank), category: inferCategory(b.domain_from),
    firstSeen: b.first_seen ? new Date(b.first_seen).toISOString() : now, lastChecked: b.last_seen ? new Date(b.last_seen).toISOString() : now,
    status: b.is_lost ? "lost" : b.is_new ? "new" : "active", origin: "api" as const,
  }));
}

interface DfsRefDomain { domain: string; rank: number | null; backlinks: number }

/** Top referring domains for a competitor (aggregated by domain, so far cheaper than raw backlinks). */
export async function fetchRefDomains(domain: string, limit = 300): Promise<RefDomain[]> {
  const items = await post<DfsRefDomain>("/backlinks/referring_domains/live", {
    target: domain, limit, order_by: ["rank,desc"], backlinks_status_type: "live", include_subdomains: true,
  });
  return items.map((r) => ({ domain: host(r.domain), dr: toDr(r.rank), category: inferCategory(r.domain), backlinks: r.backlinks }));
}
