import { NextResponse } from "next/server";
import { cleanDomain } from "@/lib/store";
import { setRefs } from "@/lib/free/graphstore";

/** POST { domain, domains: "a.com\nb.com..." } - paste referring domains for a site (free mode). */
export async function POST(req: Request) {
  const { domain, domains } = await req.json();
  const d = cleanDomain(String(domain ?? ""));
  const list = String(domains ?? "").split(/[\s,;]+/).map(cleanDomain).filter((x) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x));
  if (!d || !list.length) return NextResponse.json({ error: "Provide a domain and at least one referring domain" }, { status: 400 });
  setRefs(d, list);
  return NextResponse.json({ ok: true, count: new Set(list).size });
}
