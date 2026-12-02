import { readDb } from "@/lib/store";
import { competitorStats, mySummary } from "@/lib/analysis";
import { Onboard } from "@/components/Onboard";
import { CompetitorForm } from "@/components/Actions";
import { Reveal } from "@/components/Reveal";

export default async function Competitors() {
  const db = await readDb();
  if (!db.site) return <Onboard />;
  const me = mySummary(db.backlinks);
  const stats = competitorStats(db);
  const max = Math.max(me.domains, ...stats.map((s) => s.domains), 1);
  const rows = [{ domain: db.site, domains: me.domains, backlinks: me.total, avgDr: me.avgDr, dofollowPct: me.dofollowPct, gap: 0, me: true }, ...stats.map((s) => ({ ...s, me: false }))];
  return (
    <>
      <div className="top"><div><h1>Competitors</h1><p>Benchmark your link profile against up to 10 competitors and see how many referring domains you are missing.</p></div></div>
      <Reveal><div className="card" style={{ marginBottom: 18 }}><h3>Your competitors</h3><div className="sub">Add the sites you compete with in search</div><CompetitorForm list={db.competitors} /></div></Reveal>
      <Reveal delay={80}>
        <div className="card">
          <h3>Link profile comparison</h3><div className="sub">Referring domains, authority and link gap</div>
          {db.competitors.length ? (
            <div className="tbl-wrap"><table>
              <thead><tr><th>Domain</th><th>Referring domains</th><th>Backlinks</th><th>Avg DR</th><th>Dofollow</th><th>Link gap</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.domain}>
                  <td><span className="dom">{r.domain}</span>{r.me && <span className="badge b-new" style={{ marginLeft: 8 }}>you</span>}</td>
                  <td><div style={{ display: "flex", alignItems: "center", gap: 10 }}><b style={{ minWidth: 28 }}>{r.domains}</b><div className="bar" style={{ flex: 1 }}><i style={{ "--w": `${(r.domains / max) * 100}%` } as React.CSSProperties} /></div></div></td>
                  <td>{r.backlinks}</td><td><span className="dr">{r.avgDr}</span></td><td>{r.dofollowPct}%</td>
                  <td>{r.me ? "–" : <span className="badge b-lost">{r.gap} missing</span>}</td>
                </tr>))}</tbody>
            </table></div>
          ) : <div className="empty">Add a competitor above to start the comparison.</div>}
        </div>
      </Reveal>
    </>
  );
}
