// Finds the newest Common Crawl domain web-graph release. Candidates are scraped from the web-graphs page,
// then each is confirmed to exist and ranked by the Last-Modified header of its vertices paths file.
const PAGE = "https://commoncrawl.org/web-graphs";
const BASE = "https://data.commoncrawl.org/";

export const pathsUrl = (rel) => `${BASE}projects/hyperlinkgraph/${rel}/domain/${rel}-domain-vertices.paths.gz`;

export function parseCandidates(html) {
  const names = [...new Set(html.match(/cc-main-\d{4}[a-z0-9-]*[a-z0-9]/g) ?? [])];
  const year = (n) => Number(/cc-main-(\d{4})/.exec(n)[1]);
  return names.sort((a, b) => year(b) - year(a)).slice(0, 12); // newest years first; 12 HEAD checks at most
}

export async function latestRelease(fetchFn = fetch) {
  const res = await fetchFn(PAGE);
  if (!res.ok) throw new Error(`Could not read ${PAGE} (HTTP ${res.status})`);
  const found = [];
  for (const rel of parseCandidates(await res.text())) {
    try {
      const head = await fetchFn(pathsUrl(rel), { method: "HEAD" });
      if (head.ok) found.push({ rel, at: Date.parse(head.headers.get("last-modified") ?? "") || 0 });
    } catch { /* not published / unreachable */ }
  }
  if (!found.length) throw new Error("No downloadable release found. Pass --release <name> from " + PAGE);
  return found.sort((a, b) => b.at - a.at)[0].rel;
}
