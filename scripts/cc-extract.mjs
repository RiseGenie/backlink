#!/usr/bin/env node
/**
 * Extract referring domains for chosen domains from the Common Crawl domain-level web graph (open data).
 *
 *   npm run cc:extract -- --release cc-main-2025-26-... [--domains a.com,b.com]
 *   npm run cc:extract -- --vertices ./cc/vertices --edges ./cc/edges --domains a.com   (already-downloaded shards)
 *
 * Releases are listed at https://commoncrawl.org/web-graphs . Streams the (large) files once per pass,
 * never storing them: pass 1 finds the target domains' ids, pass 2 collects ids linking to them,
 * pass 3 turns those ids back into domain names. Output merges into data/cc-graph.json.
 * Expect a long run (the graph is tens of GB compressed). Domain-level only: no anchors / follow flags.
 */
import fs from "node:fs";
process.on("unhandledRejection", (e) => { console.error("Failed:", e?.cause?.code ?? e?.message ?? e); process.exit(1); });
import path from "node:path";
import zlib from "node:zlib";
import readline from "node:readline";
import { Readable } from "node:stream";
import { latestRelease } from "./cc-release.mjs";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith("--") ? [...a, [x.slice(2), all[i + 1]?.startsWith("--") ? true : all[i + 1]]] : a), []));
const BASE = "https://data.commoncrawl.org/";
const OUT = path.join(process.cwd(), "data", "cc-graph.json");
const MAX_IDS = Number(args.max ?? 500000); // per target; protects memory for giant domains

let domains = (args.domains ?? "").split(",").map((d) => d.trim().toLowerCase().replace(/^www\./, "")).filter(Boolean);
if (!domains.length) {
  try { const db = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "db.json"), "utf8")); domains = [db.site, ...db.competitors].filter(Boolean); } catch { /* none */ }
}
if (!domains.length) { console.error("No domains. Pass --domains a.com,b.com (or set your site/competitors in the app first)."); process.exit(1); }
if (args.release === "latest") {
  args.release = await latestRelease();
  console.log(`Latest release: ${args.release}`);
  if (process.argv.includes("--skip-if-current")) {
    try {
      const g = JSON.parse(fs.readFileSync(OUT, "utf8"));
      const have = new Set(Object.keys(g.targets));
      if (g.release === args.release && domains.every((d) => have.has(d))) { console.log("Already up to date; nothing to do."); process.exit(0); }
    } catch { /* no graph yet: continue */ }
  }
}
if (!args.release && !(args.vertices && args.edges)) { console.error("Pass --release <name> (see https://commoncrawl.org/web-graphs) or local --vertices/--edges paths."); process.exit(1); }

const rev = (r) => r.split(".").reverse().join(".");

async function openStream(src) {
  let stream;
  if (/^https?:/.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${src}`);
    stream = Readable.fromWeb(res.body);
  } else stream = fs.createReadStream(src);
  return /\.gz$/.test(src) ? stream.pipe(zlib.createGunzip()) : stream;
}

async function listShards(kind) {
  const local = args[kind];
  if (local) {
    return local.split(",").flatMap((p) => fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => !f.startsWith(".")).sort().map((f) => path.join(p, f)) : [p]);
  }
  const url = `${BASE}projects/hyperlinkgraph/${args.release}/domain/${args.release}-domain-${kind}.paths.gz`;
  const text = await new Promise(async (resolve, reject) => { const chunks = []; (await openStream(url)).on("data", (c) => chunks.push(c)).on("end", () => resolve(Buffer.concat(chunks).toString())).on("error", reject); });
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => BASE + l);
}

async function eachLine(shard, fn) {
  for (let attempt = 1; ; attempt++) {
    try {
      const rl = readline.createInterface({ input: await openStream(shard), crlfDelay: Infinity });
      for await (const line of rl) fn(line);
      return;
    } catch (e) {
      if (attempt >= 3) throw e;
      console.warn(`  retry ${attempt} after: ${e.message}`);
    }
  }
}

const vertexShards = await listShards("vertices");
const edgeShards = await listShards("edges");
console.log(`Targets: ${domains.join(", ")}\nShards: ${vertexShards.length} vertex, ${edgeShards.length} edge`);

// Pass 1: target ids
const wanted = new Set(domains); const targetId = new Map(); // id -> domain
let n = 0;
for (const s of vertexShards) { await eachLine(s, (line) => { const [id, r] = line.split("\t"); if (r && wanted.has(rev(r))) targetId.set(id, rev(r)); }); console.log(`[1/3] vertices ${++n}/${vertexShards.length}, found ${targetId.size}/${domains.length}`); }
const missing = domains.filter((d) => ![...targetId.values()].includes(d));
if (missing.length) console.warn(`Not in this graph (too small / not crawled): ${missing.join(", ")}`);

// Pass 2: inbound edges
const inbound = new Map([...targetId.keys()].map((id) => [id, new Set()])); n = 0;
for (const s of edgeShards) { await eachLine(s, (line) => { const t = line.indexOf("\t"); if (t < 0) return; const set = inbound.get(line.slice(t + 1)); if (set && set.size < MAX_IDS) set.add(line.slice(0, t)); }); console.log(`[2/3] edges ${++n}/${edgeShards.length}`); }

// Pass 3: ids -> names
const need = new Set(); for (const s of inbound.values()) for (const id of s) need.add(id);
const names = new Map(); n = 0;
for (const s of vertexShards) { await eachLine(s, (line) => { const t = line.indexOf("\t"); if (t < 0) return; const id = line.slice(0, t); if (need.has(id)) names.set(id, rev(line.slice(t + 1).split("\t")[0])); }); console.log(`[3/3] vertices ${++n}/${vertexShards.length}`); }

let graph = { targets: {} }; try { graph = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch { /* new */ }
for (const [id, set] of inbound) {
  const d = targetId.get(id);
  graph.targets[d] = [...new Set([...set].map((x) => names.get(x)).filter((x) => x && x !== d))];
  console.log(`${d}: ${graph.targets[d].length} referring domains${set.size >= MAX_IDS ? ` (capped at ${MAX_IDS} ids)` : ""}`);
}
graph.release = args.release ?? graph.release ?? "local";
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(graph));
console.log(`Saved ${OUT}`);
