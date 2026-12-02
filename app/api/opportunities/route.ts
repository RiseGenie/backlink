import { readDb } from "@/lib/store";
import { opportunities } from "@/lib/analysis";

export async function GET() {
  const rows = opportunities(await readDb());
  const csv = ["domain,dr,category,type,score,competitors_linking", ...rows.map((o) => [o.domain, o.dr, o.category, o.type, o.score, `"${o.linksTo.join(" | ")}"`].join(","))].join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv", "content-disposition": "attachment; filename=link-opportunities.csv" } });
}
