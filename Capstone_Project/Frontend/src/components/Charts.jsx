import React from 'react';

/* Crisp lightweight SVG charts — zero heavy charting bundle dependencies */

export function BarChart({ data = [], maxValue, height = 190, barColor = '#1b365d', unit = '' }) {
  if (!data.length) {
    return <div className="empty-state" style={{ padding: 28 }}>No chart data available</div>;
  }
  const max = maxValue || Math.max(...data.map((d) => d.value), 1);

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          height,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 12,
          padding: '12px 4px 0',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        {data.map((item) => {
          const pct = Math.max((item.value / max) * 100, item.value > 0 ? 4 : 0);
          return (
            <div
              key={item.label}
              style={{
                flex: 1,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 6,
                minWidth: 28,
              }}
            >
              <span
                className="mono"
                style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-secondary)' }}
              >
                {item.value}
                {unit}
              </span>
              <div
                title={`${item.label}: ${item.value}${unit}`}
                style={{
                  width: '100%',
                  maxWidth: 44,
                  height: `${pct}%`,
                  background: item.color || barColor,
                  borderRadius: '6px 6px 0 0',
                  transition: 'height 400ms ease',
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 12, padding: '8px 4px 0' }}>
        {data.map((item) => (
          <div
            key={item.label}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--ink-muted)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AttendanceRing({ percentage = 0, size = 128, strokeWidth = 11 }) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const color = clamped >= 85 ? '#0f766e' : clamped >= 75 ? '#1b365d' : '#b91c1c';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e9eef4"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 500ms ease' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span className="mono" style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink-primary)', lineHeight: 1 }}>
          {clamped.toFixed(1)}%
        </span>
        <span style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 4 }}>
          {clamped >= 75 ? 'Eligible' : 'Shortage'}
        </span>
      </div>
    </div>
  );
}

export function SgpaTrendChart({ semesters = [] }) {
  if (!semesters.length) {
    return <div className="empty-state" style={{ padding: 24 }}>No semester history yet</div>;
  }
  const width = 460;
  const height = 165;
  const padX = 36;
  const padY = 22;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = semesters.map((s, idx) => {
    const x = semesters.length === 1 ? width / 2 : padX + (idx / (semesters.length - 1)) * innerW;
    const y = padY + innerH - (Math.min(10, Math.max(0, s.sgpa)) / 10) * innerH;
    return { ...s, x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {[0, 5, 7.5, 10].map((tick) => {
        const y = padY + innerH - (tick / 10) * innerH;
        return (
          <g key={tick}>
            <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray={tick === 7.5 ? '4 4' : undefined} />
            <text x={padX - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8" fontFamily="JetBrains Mono">
              {tick}
            </text>
          </g>
        );
      })}
      {points.length > 1 && (
        <path d={linePath} fill="none" stroke="#1b365d" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      )}
      {points.map((p) => (
        <g key={p.semester}>
          <circle cx={p.x} cy={p.y} r="5.5" fill="#fff" stroke="#1b365d" strokeWidth="2.5" />
          <text x={p.x} y={p.y - 11} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a" fontFamily="JetBrains Mono">
            {p.sgpa.toFixed(2)}
          </text>
          <text x={p.x} y={height - 4} textAnchor="middle" fontSize="11" fill="#64748b">
            Sem {p.semester}
          </text>
        </g>
      ))}
    </svg>
  );
}
