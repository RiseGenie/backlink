import { readDb } from "@/lib/store";
import { opportunities, loadCompetitors } from "@/lib/analysis";

export async function GET() {
  const db = await readDb();
  const rows = opportunities(db, await loadCompetitors(db));
  const csv = ["domain,dr,category,type,score,competitors_linking", ...rows.map((o) => [o.domain, o.dr, o.category, o.type, o.score, `"${o.linksTo.join(" | ")}"`].join(","))].join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv", "content-disposition": "attachment; filename=link-opportunities.csv" } });
}
