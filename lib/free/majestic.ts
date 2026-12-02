/**
 * Free authority score from the Majestic Million (https://majestic.com/reports/majestic-million,
 * CC BY 3.0, attribution: Majestic). Download with `npm run fetch:majestic`.
 * Maps global rank (by referring subnets) to a 0-100 score. It is a heuristic, not Ahrefs DR:
 * rank 1 -> 100, rank 1,000 -> ~72, rank 1,000,000 -> ~45. Domains outside the top 1M score 0 (unknown).
 */
import fs from "fs";
import path from "path";

export const MAJESTIC_FILE = path.join(process.cwd(), "data", "majestic_million.csv");
let cache: { mtime: number; map: Map<string, number> } | null = null;

function load(): Map<string, number> | null {
  try {
    const st = fs.statSync(MAJESTIC_FILE);
    if (cache && cache.mtime === st.mtimeMs) return cache.map;
    const lines = fs.readFileSync(MAJESTIC_FILE, "utf8").split(/\r?\n/);
    const head = lines[0].split(",");
    const iRank = head.indexOf("GlobalRank"), iDom = head.indexOf("Domain");
    if (iRank < 0 || iDom < 0) return null;
    const map = new Map<string, number>();
    for (let i = 1; i < lines.length; i++) {
      const c = lines[i].split(",");
      if (c[iDom]) map.set(c[iDom].toLowerCase(), Number(c[iRank]));
    }
    cache = { mtime: st.mtimeMs, map };
    return map;
  } catch { return null; }
}

export const hasMajestic = () => fs.existsSync(MAJESTIC_FILE);

/** 0 = unknown. Tries the host, then parent domains (a.b.example.com -> b.example.com -> example.com). */
export function majesticDr(domain: string): number {
  const map = load(); if (!map) return 0;
  const parts = domain.toLowerCase().replace(/^www\./, "").split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const rank = map.get(parts.slice(i).join("."));
    if (rank) return Math.max(1, Math.min(100, Math.round(100 - (55 * Math.log10(rank)) / 6)));
  }
  return 0;
}
