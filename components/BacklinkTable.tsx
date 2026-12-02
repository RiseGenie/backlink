"use client";
import { useMemo, useState } from "react";
import type { Backlink } from "@/lib/types";
import { RowActions } from "./Actions";

const ago = (d: string) => { const n = Math.round((Date.now() - new Date(d).getTime()) / 86400000); return n <= 0 ? "today" : `${n}d ago`; };

export function BacklinkTable({ links }: { links: Backlink[] }) {
  const [f, setF] = useState<"all" | "new" | "lost" | "dofollow" | "nofollow">("all");
  const [q, setQ] = useState("");
  const rows = useMemo(() => links.filter((l) =>
    (f === "all" || f === l.status || f === l.rel) &&
    (!q || (l.sourceDomain + l.anchor + l.targetUrl).toLowerCase().includes(q.toLowerCase()))
  ).sort((a, b) => b.dr - a.dr), [links, f, q]);
  const FS = ["all", "new", "lost", "dofollow", "nofollow"] as const;
  return (
    <>
      <div className="filters">
        {FS.map((x) => <button key={x} className={`chip ${f === x ? "on" : ""}`} onClick={() => setF(x)}>{x[0].toUpperCase() + x.slice(1)}</button>)}
        <input className="input" style={{ maxWidth: 260, marginLeft: "auto", padding: "9px 18px" }} placeholder="Search domain or anchor…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="tbl-wrap">
        <table>
          <thead><tr><th>Referring page</th><th>DR</th><th>Anchor</th><th>Type</th><th>Status</th><th>First seen</th><th /></tr></thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id}>
                <td><span className="dom">{l.sourceDomain}</span>{l.origin !== "demo" && <span className="badge b-new" style={{ marginLeft: 8 }}>{l.origin === "api" ? "live data" : l.origin === "import" ? "imported" : "tracked"}</span>}<span className="url">{l.sourceUrl}</span></td>
                <td>{l.dr > 0 ? <span className="dr">{l.dr}</span> : "–"}</td>
                <td>{l.anchor || "–"}<span className="url">→ {l.targetUrl.replace("https://", "")}</span></td>
                <td><span className={`badge ${l.rel === "dofollow" ? "b-do" : "b-no"}`}>{l.rel}</span></td>
                <td><span className={`badge b-${l.status}`}>{l.status}</span></td>
                <td style={{ color: "var(--muted)" }}>{ago(l.firstSeen)}</td>
                <td><RowActions id={l.id} manual={l.origin === "manual"} real={l.origin !== "demo"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div className="empty">No backlinks match.</div>}
      </div>
    </>
  );
}
