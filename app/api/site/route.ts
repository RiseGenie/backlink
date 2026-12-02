import { NextResponse } from "next/server";
import { cleanDomain, readDb, writeDb } from "@/lib/store";
import { getBacklinks, dataMode } from "@/lib/providers";
import { seedHistory, snapshot } from "@/lib/ops";

export async function POST(req: Request) {
  const { domain } = await req.json();
  const d = cleanDomain(String(domain ?? ""));
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return NextResponse.json({ error: "Enter a valid domain, e.g. example.com" }, { status: 400 });
  let links;
  try { links = await getBacklinks(d, true); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Provider error" }, { status: 502 }); }
  const db = await readDb(); // read AFTER the provider call, which writes its cache entry to the same file
  const keep = db.site === d ? db.backlinks.filter((l) => l.origin === "manual" || l.origin === "import") : []; // keep hand-added / imported links when re-scanning the same site
  db.site = d;
  db.backlinks = [...keep, ...links];
  db.history = dataMode() === "demo" ? seedHistory(db) : db.site === d ? db.history : [];
  db.history.push(snapshot(db));
  db.lastSync = new Date().toISOString();
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
