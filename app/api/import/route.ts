import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/store";
import { importBacklinks } from "@/lib/free/csv";
import { snapshot } from "@/lib/ops";

/** POST raw CSV text (Ahrefs Webmaster Tools / Search Console export). Replaces previously imported links. */
export async function POST(req: Request) {
  const db = await readDb();
  if (!db.site) return NextResponse.json({ error: "Set your domain first" }, { status: 400 });
  const text = await req.text();
  if (text.length > 25_000_000) return NextResponse.json({ error: "File too large (25 MB max)" }, { status: 413 });
  try {
    const { links, skipped, columns } = importBacklinks(text, db.site);
    if (!links.length) return NextResponse.json({ error: "No usable rows found." }, { status: 422 });
    db.backlinks = [...db.backlinks.filter((l) => l.origin !== "import" && l.origin !== "demo"), ...links];
    db.history.push(snapshot(db));
    await writeDb(db);
    return NextResponse.json({ imported: links.length, skipped, columns });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Import failed" }, { status: 422 }); }
}
