import type { HistoryPoint } from "@/lib/types";

export function AreaChart({ data }: { data: HistoryPoint[] }) {
  const W = 700, H = 240, P = 28;
  if (data.length < 2) return <div className="empty">Not enough history yet.</div>;
  const max = Math.max(...data.map((d) => d.total)) * 1.12 || 1;
  const x = (i: number) => P + (i * (W - P * 2)) / (data.length - 1);
  const y = (v: number) => H - P - (v / max) * (H - P * 2);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.total).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${H - P} L${x(0)},${H - P} Z`;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Backlinks over time">
      <defs>
        <linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4b86ff" stopOpacity=".4" /><stop offset="1" stopColor="#4b86ff" stopOpacity="0" /></linearGradient>
        <linearGradient id="l" x1="0" x2="1"><stop offset="0" stopColor="#4b86ff" /><stop offset="1" stopColor="#0c61f8" /></linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => <line key={t} x1={P} x2={W - P} y1={H - P - t * (H - P * 2)} y2={H - P - t * (H - P * 2)} stroke="#e6eeff" />)}
      <path className="area" d={area} fill="url(#g)" />
      <path className="line" d={line} fill="none" stroke="url(#l)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.total)} r={i === data.length - 1 ? 6 : 3.5} fill="#fff" stroke="#0c61f8" strokeWidth="2.5"><title>{`${new Date(d.date).toLocaleDateString()}: ${d.total} links`}</title></circle>)}
    </svg>
  );
}
