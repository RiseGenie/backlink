import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/store";
import { verifyBacklink } from "@/lib/verify";
import { snapshot } from "@/lib/ops";
import type { Backlink } from "@/lib/types";

export async function POST(req: Request) {
  const { sourceUrl, targetUrl } = await req.json();
  const db = await readDb();
  if (!db.site) return NextResponse.json({ error: "Set your domain first" }, { status: 400 });
  let src: URL, tgt: URL;
  try { src = new URL(sourceUrl); tgt = new URL(targetUrl || `https://${db.site}`); } catch { return NextResponse.json({ error: "Invalid URL" }, { status: 400 }); }
  const r = await verifyBacklink(src.href, tgt.hostname.replace(/^www\./, ""));
  if (r.error && !r.httpStatus) return NextResponse.json({ error: `Couldn't reach that page (${r.error}). Nothing was saved.` }, { status: 422 });
  const link: Backlink = {
    id: `m-${Date.now()}`, sourceUrl: src.href, sourceDomain: src.hostname.replace(/^www\./, ""), targetUrl: tgt.href,
    anchor: r.anchor ?? "", rel: r.rel ?? "dofollow", dr: 0, category: "Manual", firstSeen: new Date().toISOString(),
    lastChecked: new Date().toISOString(), status: r.found ? "new" : "lost", origin: "manual",
  };
  db.backlinks.unshift(link);
  db.history.push(snapshot(db));
  await writeDb(db);
  return NextResponse.json({ link, verify: r });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const db = await readDb();
  db.backlinks = db.backlinks.filter((l) => l.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
