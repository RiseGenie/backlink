import { NextResponse } from "next/server";
import { cleanDomain, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const d = cleanDomain(String((await req.json()).domain ?? ""));
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return NextResponse.json({ error: "Enter a valid domain" }, { status: 400 });
  const db = await readDb();
  if (d === db.site) return NextResponse.json({ error: "That's your own domain" }, { status: 400 });
  if (db.competitors.length >= 10) return NextResponse.json({ error: "Up to 10 competitors" }, { status: 400 });
  if (!db.competitors.includes(d)) db.competitors.push(d);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const d = new URL(req.url).searchParams.get("domain");
  const db = await readDb();
  db.competitors = db.competitors.filter((c) => c !== d);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
