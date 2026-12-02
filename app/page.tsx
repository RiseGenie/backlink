import { readDb } from "@/lib/store";
import { mySummary, opportunities, loadCompetitors } from "@/lib/analysis";
import { Onboard } from "@/components/Onboard";
import { Reveal, CountUp } from "@/components/Reveal";
import { AreaChart } from "@/components/AreaChart";
import { SyncButton } from "@/components/Actions";
import { I } from "@/components/Icons";
import Link from "next/link";

export default async function Dashboard() {
  const db = await readDb();
  if (!db.site) return <Onboard />;
  const s = mySummary(db.backlinks);
  const opps = opportunities(db, await loadCompetitors(db)).slice(0, 5);
  const recent = [...db.backlinks].filter((l) => l.status !== "active").sort((a, b) => +new Date(b.firstSeen) - +new Date(a.firstSeen)).slice(0, 6);
  const domains = [...new Set(db.backlinks.map((l) => l.sourceDomain))];
  const kpis = [
    { label: "Total backlinks", v: s.total, ico: I.link, d: `+${s.newCount} new`, up: true, hero: true },
    { label: "Referring domains", v: s.domains, ico: I.globe, d: "unique sources", up: true },
    { label: "Average DR", v: s.avgDr, ico: I.star, d: `${s.dofollowPct}% dofollow`, up: true },
    { label: "Lost links", v: s.lostCount, ico: I.alert, d: s.lostCount ? "needs attention" : "all healthy", up: !s.lostCount },
  ];
  return (
    <>
      <div className="top">
        <div>
          <span className="pill-tag"><i />Monitoring</span>
          <h1 style={{ marginTop: 10 }}>{db.site}</h1>
          <p>Backlink health at a glance. Sample data is shown until DataForSEO keys are set (see README); tracked links are verified against the real web.</p>
        </div>
        <SyncButton />
      </div>
      <div className="grid g4" style={{ marginBottom: 18 }}>
        {kpis.map((k, i) => (
          <Reveal key={k.label} delay={i * 80}>
            <div className={`card kpi ${k.hero ? "hero" : ""}`}>
              <div className="ico">{k.ico}</div>
              <div className="label">{k.label}</div>
              <div className="val"><CountUp value={k.v} /></div>
              <div className={`delta ${k.hero ? "" : k.up ? "up" : "down"}`}>{k.d}</div>
            </div>
          </Reveal>
        ))}
      </div>
      <div className="grid g2" style={{ marginBottom: 18 }}>
        <Reveal><div className="card"><h3>Backlink growth</h3><div className="sub">Total live backlinks over the last 12 weeks</div><AreaChart data={db.history} /></div></Reveal>
        <Reveal delay={100}>
          <div className="card" style={{ height: "100%" }}>
            <h3>New &amp; lost</h3><div className="sub">Latest changes</div>
            {recent.length ? recent.map((l) => (
              <div key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f0f3fb" }}>
                <span className="dom" style={{ fontSize: 14 }}>{l.sourceDomain}</span><span className={`badge b-${l.status}`}>{l.status}</span>
              </div>
            )) : <div className="empty">No changes yet.</div>}
          </div>
        </Reveal>
      </div>
      <Reveal>
        <div className="card" style={{ marginBottom: 18 }}>
          <h3>Referring domains</h3><div className="sub">Sites currently linking to you</div>
          <div className="marquee"><div className="track">{[...domains, ...domains].map((d, i) => <span className="mq" key={i}>{d}</span>)}</div></div>
        </div>
      </Reveal>
      <Reveal>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div><h3>Top link opportunities</h3><div className="sub">Domains linking to competitors but not to you</div></div>
            <Link href="/opportunities" className="btn ghost sm">See all →</Link>
          </div>
          {opps.length ? opps.map((o) => (
            <div key={o.domain} style={{ display: "flex", gap: 14, alignItems: "center", padding: "12px 0", borderBottom: "1px solid #f0f3fb" }}>
              <span className="dr">{o.dr}</span><div style={{ flex: 1 }}><div className="dom">{o.domain}</div><div className="url" style={{ maxWidth: "none" }}>{o.type} · linked by {o.linksTo.join(", ")}</div></div>
              <span className="badge b-new">score {o.score}</span>
            </div>
          )) : <div className="empty">Add competitors to unlock opportunities. <Link href="/competitors">Add competitors →</Link></div>}
        </div>
      </Reveal>
    </>
  );
}
