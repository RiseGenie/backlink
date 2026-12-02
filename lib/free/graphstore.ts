/**
 * Referring-domain store for the free mode: data/cc-graph.json
 *   { release, targets: { "example.com": ["linking1.com", ...] } }
 * Filled by `npm run cc:extract` (Common Crawl domain web graph, open data) and/or by pasting
 * referring-domain lists in the UI. Domain-level only: no anchors, no follow flags.
 */
import fs from "fs";
import path from "path";

export const GRAPH_FILE = path.join(process.env.VERCEL ? "/tmp/backlink-data" : path.join(process.cwd(), "data"), "cc-graph.json");
export interface Graph { release?: string; targets: Record<string, string[]> }

export const hasGraph = () => fs.existsSync(GRAPH_FILE);
let cache: { mtime: number; g: Graph } | null = null; // the file can be large; parse once per change
export function readGraph(): Graph {
  try {
    const mtime = fs.statSync(GRAPH_FILE).mtimeMs;
    if (cache?.mtime === mtime) return cache.g;
    const j = JSON.parse(fs.readFileSync(GRAPH_FILE, "utf8"));
    cache = { mtime, g: { release: j.release, targets: j.targets ?? {} } };
    return cache.g;
  } catch { return { targets: {} }; }
}
export function writeGraph(g: Graph) {
  fs.mkdirSync(path.dirname(GRAPH_FILE), { recursive: true });
  fs.writeFileSync(GRAPH_FILE, JSON.stringify(g)); cache = null;
}
export const refsFor = (domain: string): string[] | undefined => readGraph().targets[domain];
export function setRefs(domain: string, refs: string[]) {
  const g = readGraph(); g.targets[domain] = [...new Set(refs)]; writeGraph(g);
}
