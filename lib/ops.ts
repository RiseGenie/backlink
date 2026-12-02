import { readDb, writeDb } from "./store";
import { verifyBacklink } from "./verify";
import type { Db, HistoryPoint } from "./types";

export function snapshot(db: Db): HistoryPoint {
  const live = db.backlinks.filter((l) => l.status !== "lost");
  return { date: new Date().toISOString(), total: live.length, domains: new Set(live.map((l) => l.sourceDomain)).size };
}

/** Seeds a plausible 12-week trend ending at the current total (demo data only). */
export function seedHistory(db: Db): HistoryPoint[] {
  const end = snapshot(db);
  return Array.from({ length: 12 }, (_, i) => {
    const f = (i + 1) / 12;
    const k = 0.45 + 0.55 * f * f * (3 - 2 * f);
    return {
      date: new Date(Date.now() - (11 - i) * 7 * 86400000).toISOString(),
      total: Math.max(0, Math.round(end.total * k)),
      domains: Math.max(0, Math.round(end.domains * k)),
    };
  });
}

/** Re-verifies every manually added backlink against the live web. */
export async function syncAll(): Promise<{ checked: number; lost: number; recovered: number }> {
  const db = await readDb();
  const now = new Date().toISOString();
  let checked = 0, lost = 0, recovered = 0;
  const targets = db.backlinks.filter((l) => l.origin !== "demo");
  const results: { l: (typeof targets)[number]; r: Awaited<ReturnType<typeof verifyBacklink>> }[] = [];
  for (let i = 0; i < targets.length; i += 10) // 10 at a time to stay polite
    results.push(...(await Promise.all(targets.slice(i, i + 10).map(async (l) => ({ l, r: await verifyBacklink(l.sourceUrl, new URL(l.targetUrl).hostname.replace(/^www\./, "")) })))));
  for (const { l, r } of results) {
    checked++;
    if (r.found) { if (l.status === "lost") recovered++; l.status = l.status === "lost" ? "active" : l.status; if (r.rel) l.rel = r.rel; if (r.anchor) l.anchor = r.anchor; }
    else if (r.httpStatus) { if (l.status !== "lost") lost++; l.status = "lost"; } // fetched fine but link gone (or HTTP error); network errors leave status unchanged
    l.lastChecked = now;
  }
  for (const l of db.backlinks) if (l.origin === "demo") l.lastChecked = now;
  db.history.push(snapshot(db));
  db.lastSync = now;
  await writeDb(db);
  return { checked, lost, recovered };
}
