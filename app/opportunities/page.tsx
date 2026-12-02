import { readDb } from "@/lib/store";
import { opportunities, loadCompetitors } from "@/lib/analysis";
import { Onboard } from "@/components/Onboard";
import { Reveal } from "@/components/Reveal";
import Link from "next/link";

export default async function Opportunities() {
  const db = await readDb();
  if (!db.site) return <Onboard />;
  const loaded = await loadCompetitors(db);
  const opps = opportunities(db, loaded);
  const types = [...new Set(opps.map((o) => o.type))];
  return (
    <>
      <div className="top">
        <div><h1>Link opportunities</h1><p>Sites that link to your competitors but not to you, ranked by authority and how many competitors they link to.</p></div>
        {opps.length > 0 && <a className="btn" href="/api/opportunities">⬇ Export CSV</a>}
      </div>
      {loaded.list.filter((l) => l.error).map((l) => <div key={l.domain} className="err l" style={{ marginBottom: 10 }}>{l.domain}: {l.error}</div>)}
      {!opps.length ? (
        <div className="card empty">No opportunities yet. <Link href="/competitors">Add competitors →</Link></div>
      ) : (
        <>
          <Reveal><div className="tag-row" style={{ marginBottom: 18 }}>{types.map((t) => <span key={t} className="mq">{t} · {opps.filter((o) => o.type === t).length}</span>)}</div></Reveal>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))" }}>
            {opps.slice(0, 30).map((o, i) => (
              <Reveal key={o.domain} delay={(i % 6) * 60}>
                <div className="card kpi" style={{ height: "100%" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span className="dr">{o.dr}</span><span className="badge b-new">score {o.score}</span>
                  </div>
                  <div className="dom" style={{ fontSize: 17 }}>{o.domain}</div>
                  <div style={{ margin: "6px 0 10px" }}><span className="badge b-cat">{o.type}</span></div>
                  <p style={{ fontSize: 13.5, color: "var(--muted)" }}>{o.reason}</p>
                  <div className="url" style={{ maxWidth: "none", marginTop: 10 }}>Links to: {o.linksTo.join(", ")}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </>
      )}
    </>
  );
}
