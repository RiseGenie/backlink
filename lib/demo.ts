/**
 * DEMO provider (fallback when DataForSEO credentials are not set): deterministic sample data seeded from the domain name so the
 * whole product (dashboard, gap analysis, opportunities) can be explored without
 * paid API keys. Swap `getProfile` for a real index (DataForSEO, Ahrefs, Moz,
 * Majestic...) to get production data. Everything downstream only needs the
 * `Backlink[]` shape.
 */
import type { Backlink } from "./types";

interface PoolSite { d: string; dr: number; cat: string }

export const POOL: PoolSite[] = [
  { d: "techcrunch.com", dr: 93, cat: "News & Media" }, { d: "forbes.com", dr: 94, cat: "News & Media" },
  { d: "entrepreneur.com", dr: 91, cat: "News & Media" }, { d: "inc.com", dr: 92, cat: "News & Media" },
  { d: "searchenginejournal.com", dr: 90, cat: "Marketing Blog" }, { d: "hubspot.com", dr: 93, cat: "Marketing Blog" },
  { d: "neilpatel.com", dr: 89, cat: "Marketing Blog" }, { d: "moz.com", dr: 91, cat: "Marketing Blog" },
  { d: "backlinko.com", dr: 84, cat: "Marketing Blog" }, { d: "semrush.com", dr: 91, cat: "Marketing Blog" },
  { d: "ahrefs.com", dr: 91, cat: "Marketing Blog" }, { d: "copyblogger.com", dr: 85, cat: "Marketing Blog" },
  { d: "socialmediaexaminer.com", dr: 85, cat: "Marketing Blog" }, { d: "contentmarketinginstitute.com", dr: 87, cat: "Marketing Blog" },
  { d: "g2.com", dr: 91, cat: "Directory" }, { d: "capterra.com", dr: 91, cat: "Directory" },
  { d: "clutch.co", dr: 87, cat: "Directory" }, { d: "trustpilot.com", dr: 93, cat: "Directory" },
  { d: "producthunt.com", dr: 90, cat: "Directory" }, { d: "crunchbase.com", dr: 91, cat: "Directory" },
  { d: "sortlist.com", dr: 76, cat: "Directory" }, { d: "goodfirms.co", dr: 77, cat: "Directory" },
  { d: "reddit.com", dr: 96, cat: "Community" }, { d: "quora.com", dr: 92, cat: "Community" },
  { d: "indiehackers.com", dr: 79, cat: "Community" }, { d: "medium.com", dr: 95, cat: "Community" },
  { d: "dev.to", dr: 88, cat: "Community" }, { d: "hashnode.com", dr: 82, cat: "Community" },
  { d: "stanford.edu", dr: 93, cat: "Education" }, { d: "mit.edu", dr: 94, cat: "Education" },
  { d: "harvard.edu", dr: 94, cat: "Education" }, { d: "ox.ac.uk", dr: 92, cat: "Education" },
  { d: "smallbiztrends.com", dr: 74, cat: "Resource Page" }, { d: "business2community.com", dr: 82, cat: "Resource Page" },
  { d: "sitepoint.com", dr: 88, cat: "Resource Page" }, { d: "smashingmagazine.com", dr: 90, cat: "Resource Page" },
  { d: "growthhackers.com", dr: 72, cat: "Resource Page" }, { d: "marketingprofs.com", dr: 82, cat: "Resource Page" },
  { d: "agencyanalytics.com", dr: 79, cat: "Agency Blog" }, { d: "wpbeginner.com", dr: 88, cat: "Agency Blog" },
  { d: "zapier.com", dr: 92, cat: "Agency Blog" }, { d: "buffer.com", dr: 90, cat: "Agency Blog" },
  { d: "sproutsocial.com", dr: 90, cat: "Agency Blog" }, { d: "databox.com", dr: 82, cat: "Agency Blog" },
  { d: "podcasts.apple.com", dr: 98, cat: "Podcast" }, { d: "buzzsprout.com", dr: 83, cat: "Podcast" },
  { d: "listennotes.com", dr: 70, cat: "Podcast" }, { d: "podchaser.com", dr: 72, cat: "Podcast" },
];

const ANCHORS = ["", "click here", "this guide", "read more", "best tools", "see the full list", "case study", "our platform", "homepage", "official site"];
const PATHS = ["", "/", "/pricing", "/blog", "/services", "/about", "/resources"];

function hash(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

/** Sample backlink profile for `domain`. Competitors share ~35% of the pool with each other. */
export function demoProfile(domain: string, isCompetitor = false): Backlink[] {
  const r = rng(hash(domain));
  const shared = rng(hash("shared-core"));
  const core = POOL.filter(() => shared() < 0.45);
  const pool = POOL.filter((p) => core.includes(p) ? r() < 0.7 : r() < (isCompetitor ? 0.55 : 0.3));
  const brand = domain.split(".")[0];
  return pool.map((p, i) => {
    const age = Math.floor(r() * 400) + 3;
    const anchor = ANCHORS[Math.floor(r() * ANCHORS.length)] || brand;
    const path = PATHS[Math.floor(r() * PATHS.length)];
    const slug = ["blog/best-tools", "resources", "tools/list", "guides/seo", "directory", "reviews"][Math.floor(r() * 6)];
    return {
      id: `${domain}-${i}-${hash(p.d) % 9999}`,
      sourceUrl: `https://${p.d}/${slug}`,
      sourceDomain: p.d,
      targetUrl: `https://${domain}${path}`,
      anchor,
      rel: r() < 0.72 ? "dofollow" : "nofollow",
      dr: Math.max(1, Math.min(100, p.dr + Math.floor(r() * 5) - 2)),
      category: p.cat,
      firstSeen: daysAgo(age),
      lastChecked: daysAgo(Math.floor(r() * 3)),
      status: age < 21 ? "new" : "active",
      origin: "demo",
    } as Backlink;
  });
}

export const opportunityType = (cat: string): { type: string; tip: string } => {
  switch (cat) {
    case "News & Media": return { type: "Digital PR", tip: "Pitch a data-led story or expert quote (HARO / Qwoted / Featured)." };
    case "Marketing Blog": return { type: "Guest post", tip: "Pitch an original, data-backed article with a contributor byline." };
    case "Directory": return { type: "Directory listing", tip: "Claim or submit a profile; ask happy clients for reviews." };
    case "Community": return { type: "Community / Q&A", tip: "Contribute genuinely helpful answers; avoid link-dropping." };
    case "Education": return { type: "Resource / scholarship", tip: "Offer a free tool, discount or scholarship for a resource page." };
    case "Resource Page": return { type: "Resource-page outreach", tip: "Suggest your guide where similar assets are already listed." };
    case "Agency Blog": return { type: "Partner mention", tip: "Offer an integration, template or co-authored post." };
    case "Podcast": return { type: "Podcast guesting", tip: "Pitch a topical episode; show notes usually carry a link." };
    default: return { type: "Outreach", tip: "Personalised outreach with a clear value exchange." };
  }
};
