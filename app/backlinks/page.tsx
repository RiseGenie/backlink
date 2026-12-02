import { readDb } from "@/lib/store";
import { Onboard } from "@/components/Onboard";
import { BacklinkTable } from "@/components/BacklinkTable";
import { AddBacklink, ImportCsv, SyncButton } from "@/components/Actions";
import { Reveal } from "@/components/Reveal";

export default async function Backlinks() {
  const db = await readDb();
  if (!db.site) return <Onboard />;
  return (
    <>
      <div className="top"><div><h1>Backlinks</h1><p>Every link pointing at {db.site}. Add a real backlink and it is fetched and verified (presence, dofollow/nofollow, anchor).</p></div><SyncButton /></div>
      <Reveal><div className="card" style={{ marginBottom: 18 }}><h3>Track a backlink</h3><div className="sub">Paste a page that should link to you</div><AddBacklink /></div></Reveal>
      <Reveal><div className="card" style={{ marginBottom: 18 }}><h3>Import your backlinks (free)</h3><div className="sub">Export from Ahrefs Webmaster Tools (free for sites you own) or Google Search Console → Links, then upload the CSV. Columns are detected automatically.</div><ImportCsv /></div></Reveal>
      <Reveal delay={80}><div className="card"><BacklinkTable links={db.backlinks} /></div></Reveal>
    </>
  );
}
