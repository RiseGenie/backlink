import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/store";
import { verifyBacklink } from "@/lib/verify";

export async function POST(req: Request) {
  const { id } = await req.json();
  const db = await readDb();
  const l = db.backlinks.find((x) => x.id === id);
  if (!l) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (l.origin === "demo") return NextResponse.json({ error: "Demo links are sample data and can't be verified live. Connect DataForSEO or add a real backlink." }, { status: 400 });
  const r = await verifyBacklink(l.sourceUrl, new URL(l.targetUrl).hostname.replace(/^www\./, ""));
  l.lastChecked = new Date().toISOString();
  if (r.found) { l.status = l.status === "lost" ? "active" : l.status; if (r.rel) l.rel = r.rel; if (r.anchor) l.anchor = r.anchor; }
  else if (r.httpStatus) l.status = "lost";
  await writeDb(db);
  return NextResponse.json({ link: l, verify: r });
}
