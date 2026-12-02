import { NextResponse } from "next/server";
import { cleanDomain, readDb, writeDb } from "@/lib/store";
import { getProfile } from "@/lib/provider";
import { seedHistory, snapshot } from "@/lib/ops";

export async function POST(req: Request) {
  const { domain } = await req.json();
  const d = cleanDomain(String(domain ?? ""));
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return NextResponse.json({ error: "Enter a valid domain, e.g. example.com" }, { status: 400 });
  const db = await readDb();
  db.site = d;
  db.backlinks = getProfile(d);
  db.history = seedHistory(db);
  db.history[db.history.length - 1] = snapshot(db);
  db.lastSync = new Date().toISOString();
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
