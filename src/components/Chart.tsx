/** 依存なしの小さなSVGグラフ（棒・折れ線） */
export function BarChart({ data, unit = '', color = 'var(--coral)', height = 120 }:
  { data: { label: string; value: number | null }[]; unit?: string; color?: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value ?? 0));
  const w = 100 / data.length;
  if (data.every((d) => !d.value)) return <div className="empty">まだ記録がありません。学習するとここに棒グラフが伸びていきます。</div>;
  return (
    <svg viewBox={`0 0 100 ${height / 3 + 10}`} width="100%" role="img" aria-label="グラフ" style={{ overflow: 'visible' }}>
      {data.map((d, i) => {
        const h = ((d.value ?? 0) / max) * (height / 3 - 6);
        const x = i * w + w * 0.18;
        return (
          <g key={i}>
            <rect x={x} y={height / 3 - h} width={w * 0.64} height={Math.max(h, d.value ? 0.6 : 0)} rx="1" fill={color} opacity={d.value == null ? 0.2 : 1} />
            {d.value != null && d.value > 0 && <text x={x + w * 0.32} y={height / 3 - h - 1.5} fontSize="3.2" textAnchor="middle" fill="#2b2420">{d.value}{unit}</text>}
            <text x={x + w * 0.32} y={height / 3 + 5} fontSize="3.2" textAnchor="middle" fill="#7a6e64">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function LineChart({ data, unit = '%', color = 'var(--ink)', max = 100 }:
  { data: { label: string; value: number | null }[]; unit?: string; color?: string; max?: number }) {
  const H = 34, w = 100 / data.length;
  if (data.every((d) => d.value == null)) return <div className="empty">まだ記録がありません。</div>;
  const pts = data.map((d, i) => (d.value == null ? null : { x: i * w + w / 2, y: H - (d.value / max) * (H - 6), v: d.value }));
  const path = pts.filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p!.x},${p!.y}`).join(' ');
  return (
    <svg viewBox={`0 0 100 ${H + 10}`} width="100%" role="img" aria-label="グラフ" style={{ overflow: 'visible' }}>
      <line x1="0" x2="100" y1={H} y2={H} stroke="#eadfce" strokeWidth="0.4" />
      {path && <path d={path} fill="none" stroke={color} strokeWidth="0.9" />}
      {pts.map((p, i) => p && (
        <g key={i}><circle cx={p.x} cy={p.y} r="1.3" fill={color} /><text x={p.x} y={p.y - 2.5} fontSize="3.2" textAnchor="middle">{p.v}{unit}</text></g>
      ))}
      {data.map((d, i) => <text key={i} x={i * w + w / 2} y={H + 5} fontSize="3.2" textAnchor="middle" fill="#7a6e64">{d.label}</text>)}
    </svg>
  );
}
