import { promises as fs } from "fs";
import path from "path";
import type { Db } from "./types";

// Serverless hosts (Vercel) have a read-only project dir; only /tmp is writable (and ephemeral).
export const DATA_DIR = process.env.VERCEL ? "/tmp/backlink-data" : path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "db.json");

const empty = (): Db => ({ site: null, competitors: [], backlinks: [], history: [], lastSync: null, cache: {} });

export async function readDb(): Promise<Db> {
  try {
    return { ...empty(), ...JSON.parse(await fs.readFile(FILE, "utf8")) };
  } catch {
    return empty();
  }
}

export async function writeDb(db: Db): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}

export function cleanDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split("?")[0];
}
