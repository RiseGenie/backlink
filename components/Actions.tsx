"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Something went wrong");
  return j;
}

export function SiteForm({ initial, dark = false }: { initial?: string; dark?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await call("/api/site", "POST", { domain: v }); router.refresh(); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit}>
      <div className="inline-form">
        <input className="input" placeholder="yourdomain.com" value={v} onChange={(e) => setV(e.target.value)} aria-label="Your domain" />
        <button className="btn" disabled={busy || !v.trim()}>{busy ? "Scanning…" : initial ? "Change site" : "Start monitoring"}</button>
      </div>
      {err && <div className={dark ? "err" : "err l"}>{err}</div>}
    </form>
  );
}

export function SyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    setBusy(true); setMsg("");
    try { const r = await call("/api/sync", "POST"); setMsg(r.checked ? `Checked ${r.checked} live link${r.checked > 1 ? "s" : ""} · ${r.lost} lost · ${r.recovered} recovered` : "Refreshed. Add real backlinks to verify them live."); router.refresh(); } catch (x) { setMsg((x as Error).message); }
    setBusy(false);
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <button className="btn ghost" onClick={go} disabled={busy}>{busy ? "Checking…" : "↻ Check links now"}</button>
      {msg && <span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600 }}>{msg}</span>}
    </span>
  );
}

export function AddBacklink() {
  const router = useRouter();
  const [src, setSrc] = useState(""); const [tgt, setTgt] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [bad, setBad] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const r = await call("/api/backlinks", "POST", { sourceUrl: src, targetUrl: tgt });
      setBad(!r.verify.found); setMsg(r.verify.found ? `Verified ✓ ${r.verify.rel}, anchor “${r.link.anchor}”` : `Link not found on that page${r.verify.error ? ` (${r.verify.error})` : ""}. Saved as lost.`);
      setSrc(""); router.refresh();
    } catch (x) { setBad(true); setMsg((x as Error).message); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit}>
      <div className="inline-form">
        <input className="input" placeholder="Page that links to you (https://…)" value={src} onChange={(e) => setSrc(e.target.value)} aria-label="Source page URL" />
        <input className="input" placeholder="Your page (optional)" value={tgt} onChange={(e) => setTgt(e.target.value)} aria-label="Target URL" />
        <button className="btn" disabled={busy || !src.trim()}>{busy ? "Verifying…" : "Add & verify"}</button>
      </div>
      {msg && <div className={bad ? "err l" : "err l"} style={{ color: bad ? "var(--red)" : "var(--green)" }}>{msg}</div>}
    </form>
  );
}

export function RowActions({ id, manual, real }: { id: string; manual: boolean; real: boolean }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  async function verify() { setBusy(true); try { await call("/api/verify", "POST", { id }); } catch (x) { alert((x as Error).message); } setBusy(false); router.refresh(); }
  async function del() { setBusy(true); await call(`/api/backlinks?id=${encodeURIComponent(id)}`, "DELETE"); setBusy(false); router.refresh(); }
  return (
    <span style={{ display: "inline-flex", gap: 6 }}>
      <button className="btn ghost sm" onClick={verify} disabled={busy || !real} title={real ? "Re-check this link" : "Demo data can't be verified"}>Verify</button>
      {manual && <button className="btn danger sm" onClick={del} disabled={busy}>✕</button>}
    </span>
  );
}

export function CompetitorForm({ list }: { list: string[] }) {
  const router = useRouter(); const [v, setV] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function add(e: FormEvent) { e.preventDefault(); setBusy(true); setErr(""); try { await call("/api/competitors", "POST", { domain: v }); setV(""); router.refresh(); } catch (x) { setErr((x as Error).message); } setBusy(false); }
  async function rm(d: string) { await call(`/api/competitors?domain=${encodeURIComponent(d)}`, "DELETE"); router.refresh(); }
  return (
    <div>
      <form onSubmit={add} className="inline-form" style={{ marginBottom: 14 }}>
        <input className="input" placeholder="competitor.com" value={v} onChange={(e) => setV(e.target.value)} aria-label="Competitor domain" />
        <button className="btn" disabled={busy || !v.trim()}>Add competitor</button>
      </form>
      {err && <div className="err l" style={{ marginBottom: 12 }}>{err}</div>}
      <div className="tag-row">{list.map((c) => <span className="comp" key={c}>{c}<button onClick={() => rm(c)} aria-label={`Remove ${c}`}>×</button></span>)}</div>
    </div>
  );
}
