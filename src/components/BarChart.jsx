import { useState } from 'react';

export default function BarChart({ results }) {
  const [tooltip, setTooltip] = useState(null);

  const W = 600;
  const H = 200;
  const PAD_LEFT = 48;
  const PAD_RIGHT = 16;
  const PAD_TOP = 16;
  const PAD_BOTTOM = 28;
  const chartW = W - PAD_LEFT - PAD_RIGHT;
  const chartH = H - PAD_TOP - PAD_BOTTOM;

  const n = results.length;
  const slotW = n > 0 ? chartW / n : chartW;
  const toX = i => PAD_LEFT + slotW * i + slotW / 2;

  const successPoints = results
    .map((r, i) => typeof r === 'number' ? { x: toX(i), t: r, idx: i } : null)
    .filter(Boolean);

  const maxTime = successPoints.length > 0 ? (Math.max(...successPoints.map(p => p.t)) || 1) : 1;
  const toY = t => PAD_TOP + chartH - (t / maxTime) * chartH;

  const segments = [];
  for (let k = 0; k < successPoints.length - 1; k++) {
    const p1 = successPoints[k];
    const p2 = successPoints[k + 1];
    let red = false;
    for (let m = p1.idx + 1; m < p2.idx; m++) {
      if (typeof results[m] !== 'number') { red = true; break; }
    }
    segments.push({
      x1: p1.x, y1: toY(p1.t),
      x2: p2.x, y2: toY(p2.t),
      red,
    });
  }

  const seen = new Set();
  const gridTimes = [0, maxTime / 2, maxTime].filter(t => {
    const label = Math.round(t);
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="bar-chart-svg"
      aria-label="Reaction time chart"
    >
      {gridTimes.map((t, idx) => {
        const y = toY(t);
        return (
          <g key={idx}>
            <line
              x1={PAD_LEFT} y1={y} x2={W - PAD_RIGHT} y2={y}
              stroke="#2e2e2e" strokeWidth="1"
            />
            <text
              x={PAD_LEFT - 6} y={y + 4}
              fill="#666" fontSize="11" textAnchor="end"
              fontFamily="system-ui"
            >
              {Math.round(t)}
            </text>
          </g>
        );
      })}

      {segments.map((s, i) => (
        <line
          key={i}
          x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2}
          stroke={s.red ? '#ef4444' : '#4b5563'}
          strokeWidth="2"
        />
      ))}

      {successPoints.map((p, i) => {
        const py = toY(p.t);
        return (
          <g key={i}>
            <circle cx={p.x} cy={py} r="4" fill="#60a5fa" />
            <circle
              cx={p.x} cy={py} r="14" fill="transparent"
              style={{ cursor: 'default' }}
              onMouseEnter={() => setTooltip({ x: p.x, y: py, t: p.t, num: p.idx + 1 })}
              onMouseLeave={() => setTooltip(null)}
            />
          </g>
        );
      })}

      {results.map((_, i) => (
        <text
          key={i}
          x={toX(i)} y={H - 6}
          fill="#555" fontSize="11" textAnchor="middle"
          fontFamily="system-ui"
        >
          {i + 1}
        </text>
      ))}

      {tooltip && (() => {
        const label = `#${tooltip.num}: ${tooltip.t.toFixed(2)}ms`;
        const labelW = label.length * 6.8 + 16;
        const above = tooltip.y > 42;
        const ty = above ? tooltip.y - 26 : tooltip.y + 20;
        let tx = tooltip.x;
        if (tx - labelW / 2 < PAD_LEFT) tx = PAD_LEFT + labelW / 2;
        if (tx + labelW / 2 > W - PAD_RIGHT) tx = W - PAD_RIGHT - labelW / 2;
        return (
          <g style={{ pointerEvents: 'none' }}>
            <rect
              x={tx - labelW / 2} y={ty - 14}
              width={labelW} height={18} rx="4"
              fill="#242424" stroke="#3b82f6" strokeWidth="1"
            />
            <text
              x={tx} y={ty}
              fill="#fff" fontSize="11" textAnchor="middle"
              fontFamily="system-ui"
            >
              {label}
            </text>
          </g>
        );
      })()}
    </svg>
  );
}
