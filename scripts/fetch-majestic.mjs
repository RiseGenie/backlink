#!/usr/bin/env node
// Downloads the free Majestic Million (CC BY 3.0, attribution: Majestic) used as the authority score. Max once per 24h per Majestic's request.
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
const out = path.join(process.cwd(), "data", "majestic_million.csv");
if (fs.existsSync(out) && Date.now() - fs.statSync(out).mtimeMs < 86400000) { console.log("Already downloaded within 24h; skipping."); process.exit(0); }
fs.mkdirSync(path.dirname(out), { recursive: true });
const res = await fetch("https://downloads.majestic.com/majestic_million.csv");
if (!res.ok) { console.error(`HTTP ${res.status}`); process.exit(1); }
await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(out));
console.log(`Saved ${out}`);
