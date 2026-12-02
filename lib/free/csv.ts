/** Import backlinks exported from Ahrefs Webmaster Tools / Google Search Console / Bing (CSV). */
import type { Backlink } from "../types";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cur = "", q = false;
  text = text.replace(/^﻿/, "");
  const delim = (text.split("\n")[0].match(/\t/g)?.length ?? 0) > (text.split("\n")[0].match(/,/g)?.length ?? 0) ? "\t" : (text.split("\n")[0].match(/;/g)?.length ?? 0) > (text.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const ALIASES = {
  source: ["referringpageurl", "referringpage", "linkingpage", "sourceurl", "fromurl", "urlfrom", "referringurl", "sourcepage", "source", "linkingpageurl"],
  site: ["site", "domain", "referringdomain", "linkingsite", "sourcedomain"],
  target: ["targeturl", "linkurl", "urlto", "tourl", "target", "linkedpage", "targetpage", "linkedurl"],
  anchor: ["anchor", "anchortext", "linkanchor", "anchorandtargeturl"],
  nofollow: ["nofollow", "rel", "linktype", "type", "follow", "dofollow"],
  dr: ["domainrating", "dr", "domainauthority", "da", "domainscore", "authorityscore"],
  first: ["firstseen", "firstdiscovered", "discovered", "firstcrawled", "date"],
  last: ["lastseen", "lastcrawled", "lastchecked", "lastvisited"],
};

export interface ImportResult { links: Backlink[]; skipped: number; columns: string[] }

export function importBacklinks(text: string, site: string): ImportResult {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("The file has no data rows.");
  const head = rows[0].map(norm);
  const find = (names: string[]) => head.findIndex((h) => names.includes(h));
  const iSrc = find(ALIASES.source), iSite = find(ALIASES.site);
  if (iSrc < 0 && iSite < 0) throw new Error(`Couldn't find a source column. Expected a header like "Referring page URL" (Ahrefs) or "Site" (Search Console); got: ${rows[0].join(", ")}`);
  const [iTgt, iAnc, iNf, iDr, iFirst, iLast] = [ALIASES.target, ALIASES.anchor, ALIASES.nofollow, ALIASES.dr, ALIASES.first, ALIASES.last].map(find);
  const nfHeader = head[iNf];
  const now = new Date().toISOString(); const out: Backlink[] = []; const seen = new Set<string>(); let skipped = 0;
  const date = (v?: string) => { const t = v ? Date.parse(v) : NaN; return Number.isNaN(t) ? now : new Date(t).toISOString(); };
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]; const raw = (iSrc >= 0 ? row[iSrc] : row[iSite])?.trim();
    if (!raw) { skipped++; continue; }
    let src: URL; try { src = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { skipped++; continue; }
    let tgt = `https://${site}/`; if (iTgt >= 0 && row[iTgt]?.trim()) { try { tgt = new URL(row[iTgt].trim()).href; } catch { /* keep default */ } }
    const key = src.href + "→" + tgt; if (seen.has(key)) continue; seen.add(key);
    const nfVal = iNf >= 0 ? (row[iNf] ?? "").toLowerCase() : "";
    let nofollow = false;
    if (iNf >= 0) {
      const v = nfVal.trim();
      if (nfHeader === "follow" || nfHeader === "dofollow") nofollow = /^(false|no|0|nofollow)$/.test(v);
      else if (nfHeader === "nofollow") nofollow = /^(true|yes|1)$/.test(v) || /nofollow|sponsored|ugc/.test(v);
      else nofollow = /nofollow|sponsored|ugc/.test(v); // "rel" / "type" columns
    }
    const first = date(row[iFirst]);
    out.push({
      id: `imp-${r}-${Math.abs([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}`,
      sourceUrl: src.href, sourceDomain: src.hostname.replace(/^www\./, ""), targetUrl: tgt,
      anchor: iAnc >= 0 ? (row[iAnc] ?? "").trim().slice(0, 120) : "", rel: nofollow ? "nofollow" : "dofollow",
      dr: iDr >= 0 ? Math.max(0, Math.min(100, Math.round(Number(row[iDr]) || 0))) : 0, category: "Imported",
      firstSeen: first, lastChecked: date(row[iLast]), status: Date.now() - +new Date(first) < 21 * 86400000 && iFirst >= 0 ? "new" : "active", origin: "import",
    });
  }
  return { links: out, skipped, columns: rows[0] };
}
