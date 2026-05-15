import { useState, useEffect, useRef, useCallback } from 'react';
import SearchableSelect from './components/SearchableSelect';

const UPLOADS = '/uploads/';
const resolveImg = (src) => /^https?:\/\//.test(src) || src?.startsWith('data:') ? src : (UPLOADS + src);
const API = '/api/dashboard';

// ── Utilities ────────────────────────────────────────────────────────────────

function useCountUp(target, duration = 1500, active = true) {
  const [value, setValue] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    if (!active) return;
    setValue(0);
    const start = performance.now();
    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setValue(Math.round(target * eased));
      if (progress < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration, active]);
  return value;
}

function useIntersection(ref, threshold = 0.15) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, threshold]);
  return visible;
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  return `há ${d} dia${d !== 1 ? 's' : ''}`;
}

function ovrColor(v) {
  if (v == null) return '#888';
  if (v >= 90) return '#00c853';
  if (v >= 80) return '#8bc34a';
  if (v >= 70) return '#ffc107';
  if (v >= 60) return '#ff9800';
  return '#f44336';
}

function categoryLabel(cat) {
  if (cat === 'top_scorers') return '⚽ Artilheiros';
  if (cat === 'top_assists') return '🅰️ Assistências';
  if (cat === 'top_goalkeepers') return '🧤 Goleiros';
  return cat;
}

// ── SVG Icons ────────────────────────────────────────────────────────────────

const Ic = {
  BarChart: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /><line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  ),
  Refresh: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  Trophy: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  ),
  Shield: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Person: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Clipboard: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" />
    </svg>
  ),
  Star: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  Medal: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="15" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
      <path d="M17.62 5.44 15 8.5l-3-3-3 3-2.62-3.06L10 .44l2 2 2-2 3.62 5Z" />
    </svg>
  ),
  ChevronRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  ChevronDown: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
};

// ── Avatar helpers ────────────────────────────────────────────────────────────

function Avatar({ src, alt, size = 40, radius = '50%' }) {
  const [currentSrc, setCurrentSrc] = useState(src || null);
  const guardRef = useRef(false);
  const handleError = useCallback(() => {
    if (guardRef.current) return;
    guardRef.current = true;
    setCurrentSrc(null);
  }, []);
  if (src && currentSrc) {
    return (
      <img
        src={resolveImg(currentSrc)}
        alt={alt}
        onError={handleError}
        style={{ width: size, height: size, borderRadius: radius, objectFit: 'cover', flexShrink: 0, background: 'var(--bg-surface-2)' }}
      />
    );
  }
  const initials = (alt || '?').charAt(0).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: radius, flexShrink: 0,
      background: 'linear-gradient(135deg, rgba(0,200,83,0.25), rgba(0,200,83,0.08))',
      border: '1px solid rgba(0,200,83,0.25)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 700, color: 'var(--accent)',
    }}>
      {initials}
    </div>
  );
}

// ── Skeleton loaders ──────────────────────────────────────────────────────────

function SkeletonKpi() {
  return (
    <div className="db-kpi-card" style={{ gap: 12 }}>
      <div className="skeleton" style={{ width: 48, height: 48, borderRadius: 12 }} />
      <div style={{ flex: 1 }}>
        <div className="skeleton" style={{ width: '55%', height: 32, borderRadius: 6, marginBottom: 8 }} />
        <div className="skeleton" style={{ width: '70%', height: 14, borderRadius: 4 }} />
      </div>
    </div>
  );
}

function SkeletonSection() {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {[1, 2, 3].map(i => (
        <div key={i} className="skeleton" style={{ flex: '1 1 160px', height: 120, borderRadius: 12 }} />
      ))}
    </div>
  );
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KpiCard({ icon, label, value, color, delay = 0, onClick }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);
  const animated = useCountUp(value ?? 0, 1500, visible);

  return (
    <div
      ref={ref}
      className="db-kpi-card"
      style={{ '--delay': `${delay}ms`, cursor: onClick ? 'pointer' : 'default' }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
    >
      <div className="db-kpi-icon" style={{ background: `${color}18`, border: `1.5px solid ${color}30` }}>
        <span style={{ color }}>{icon}</span>
      </div>
      <div>
        <div className="db-kpi-value">{visible ? animated.toLocaleString('pt-BR') : 0}</div>
        <div className="db-kpi-label">{label}</div>
      </div>
    </div>
  );
}

// ── Podium Chart ──────────────────────────────────────────────────────────────

function PodiumChart({ title, data, statKey, statIcon }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);

  if (!data || data.length === 0) {
    return (
      <div className="db-podium-wrap">
        <div className="db-section-subtitle">{title}</div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '24px 0', textAlign: 'center' }}>Sem dados</div>
      </div>
    );
  }

  const order = [data[1], data[0], data[2]].filter(Boolean); // 2nd, 1st, 3rd
  const heights = [80, 110, 60];
  const medals = ['🥈', '🥇', '🥉'];
  const borderColors = ['#9e9e9e', '#ffc107', '#cd7f32'];

  return (
    <div ref={ref} className="db-podium-wrap">
      <div className="db-section-subtitle">{title}</div>

      {/* Podium top 3 */}
      <div className="db-podium" style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.4s' }}>
        {order.map((player, idx) => (
          <div
            key={player?.id ?? idx}
            className="db-podium-slot"
            style={{
              '--pod-delay': `${idx * 120}ms`,
              transform: visible ? 'translateY(0)' : 'translateY(40px)',
              opacity: visible ? 1 : 0,
              transition: `transform 0.5s ease ${idx * 120}ms, opacity 0.5s ease ${idx * 120}ms`,
            }}
          >
            <Avatar src={player?.image_path} alt={player?.name} size={idx === 1 ? 64 : 52} />
            <div className="db-podium-name">{player?.name ?? '—'}</div>
            <div className="db-podium-team">{player?.team_name ?? ''}</div>
            <div className="db-podium-stat" style={{ color: borderColors[idx] }}>
              {player?.[statKey] ?? 0} {statIcon}
            </div>
            <div className="db-podium-medal">{medals[idx]}</div>
            <div className="db-podium-base" style={{ height: heights[idx], borderColor: borderColors[idx] }} />
          </div>
        ))}
      </div>

      {/* 4th and 5th */}
      {data.slice(3, 5).map((player, idx) => (
        <div key={player.id} className="db-podium-list-row">
          <span className="db-podium-list-rank">{idx + 4}º</span>
          <Avatar src={player.image_path} alt={player.name} size={28} />
          <span className="db-podium-list-name">{player.name}</span>
          <span className="db-podium-list-team">{player.team_name}</span>
          <span className="db-podium-list-stat">{player[statKey]} {statIcon}</span>
        </div>
      ))}
    </div>
  );
}

// ── Bar Chart (pure CSS) ──────────────────────────────────────────────────────

function BarChart({ title, data, nameKey, valueKey, color = 'var(--accent)' }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);
  const max = Math.max(...(data?.map(d => d[valueKey]) ?? [1]), 1);

  return (
    <div ref={ref} className="db-chart-card">
      <div className="db-chart-title">{title}</div>
      <div className="db-bar-list">
        {(data ?? []).map((item, i) => (
          <div key={i} className="db-bar-row">
            <div className="db-bar-label">{item[nameKey]}</div>
            <div className="db-bar-track">
              <div
                className="db-bar-fill"
                style={{
                  width: visible ? `${(item[valueKey] / max) * 100}%` : '0%',
                  background: color,
                  transitionDelay: `${i * 60}ms`,
                }}
              />
            </div>
            <div className="db-bar-value">{item[valueKey]}</div>
          </div>
        ))}
        {(!data || data.length === 0) && (
          <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '16px 0', textAlign: 'center' }}>Sem dados</div>
        )}
      </div>
    </div>
  );
}

// ── Donut Chart (pure CSS/SVG) ────────────────────────────────────────────────

const DONUT_COLORS = ['#00c853','#2196f3','#ff9800','#e91e63','#9c27b0','#00bcd4','#8bc34a','#ff5722','#607d8b','#ffc107'];

function DonutChart({ title, data }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);
  const total = (data ?? []).reduce((s, d) => s + (d.count ?? 0), 0) || 1;
  const size = 160;
  const r = 60;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div ref={ref} className="db-chart-card">
      <div className="db-chart-title">{title}</div>
      <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        <svg width={size} height={size} style={{ flexShrink: 0 }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--card-border)" strokeWidth="24" />
          {(data ?? []).map((item, i) => {
            const pct = item.count / total;
            const dash = pct * circumference;
            const gap = circumference - dash;
            const seg = (
              <circle
                key={i}
                cx={cx} cy={cy} r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="24"
                strokeDasharray={`${visible ? dash : 0} ${gap}`}
                strokeDashoffset={-offset}
                style={{ transition: `stroke-dasharray 0.8s ease ${i * 80}ms`, transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px` }}
              />
            );
            offset += dash;
            return seg;
          })}
          <text x={cx} y={cy + 6} textAnchor="middle" fill="var(--text-primary)" fontSize="18" fontWeight="700">{total}</text>
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 120 }}>
          {(data ?? []).map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: DONUT_COLORS[i % DONUT_COLORS.length], flexShrink: 0 }} />
              <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{item.position}</span>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Line Chart (SVG) ─────────────────────────────────────────────────────────

const LINE_COLORS = ['#00c853', '#2196f3', '#ff9800', '#e91e63'];

function LineChart({ title, data, lines }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);
  const W = 420, H = 140;
  const pad = { t: 10, r: 10, b: 30, l: 34 };
  const iW = W - pad.l - pad.r;
  const iH = H - pad.t - pad.b;

  const maxVal = Math.max(...(data ?? []).flatMap(d => lines.map(l => d[l.key] ?? 0)), 1);
  const pts = (lineKey) =>
    (data ?? []).map((d, i) => {
      const x = pad.l + (i / Math.max(data.length - 1, 1)) * iW;
      const y = pad.t + iH - ((d[lineKey] ?? 0) / maxVal) * iH;
      return `${x},${y}`;
    }).join(' ');

  return (
    <div ref={ref} className="db-chart-card" style={{ gridColumn: 'span 2' }}>
      <div className="db-chart-title">{title}</div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
          const y = pad.t + iH * (1 - f);
          return (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="var(--card-border)" strokeWidth="1" />
              <text x={pad.l - 4} y={y + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9">{Math.round(maxVal * f)}</text>
            </g>
          );
        })}
        {/* X labels */}
        {(data ?? []).map((d, i) => {
          const x = pad.l + (i / Math.max(data.length - 1, 1)) * iW;
          const label = d.month ? d.month.slice(0, 7) : (d.season ?? i);
          return (
            <text key={i} x={x} y={H - 4} textAnchor="middle" fill="var(--text-secondary)" fontSize="9">{label}</text>
          );
        })}
        {/* Lines */}
        {lines.map((line, li) => (
          <polyline
            key={li}
            points={pts(line.key)}
            fill="none"
            stroke={LINE_COLORS[li]}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              strokeDasharray: visible ? 'none' : 9999,
              strokeDashoffset: visible ? 0 : 9999,
              transition: `stroke-dashoffset 1s ease ${li * 150}ms`,
            }}
          />
        ))}
        {/* Dots */}
        {lines.map((line, li) =>
          (data ?? []).map((d, i) => {
            const x = pad.l + (i / Math.max(data.length - 1, 1)) * iW;
            const y = pad.t + iH - ((d[line.key] ?? 0) / maxVal) * iH;
            return (
              <circle key={`${li}-${i}`} cx={x} cy={y} r={visible ? 3 : 0} fill={LINE_COLORS[li]} style={{ transition: `r 0.3s ease ${li * 150 + i * 60}ms` }}>
                <title>{`${line.label}: ${d[line.key] ?? 0}`}</title>
              </circle>
            );
          })
        )}
      </svg>
      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 8 }}>
        {lines.map((line, li) => (
          <div key={li} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <div style={{ width: 12, height: 3, background: LINE_COLORS[li], borderRadius: 2 }} />
            <span style={{ color: 'var(--text-secondary)' }}>{line.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Grouped Bar Chart (Gols vs Assists) ──────────────────────────────────────

function GroupedBarChart({ title, data }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);
  const max = Math.max(...(data ?? []).flatMap(d => [d.total_goals ?? 0, d.total_assists ?? 0]), 1);

  return (
    <div ref={ref} className="db-chart-card">
      <div className="db-chart-title">{title}</div>
      <div className="db-bar-list">
        {(data ?? []).map((item, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>{item.season}</div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div className="db-bar-track" style={{ marginBottom: 3 }}>
                  <div className="db-bar-fill" style={{ width: visible ? `${(item.total_goals / max) * 100}%` : '0%', background: '#00c853', transitionDelay: `${i * 50}ms` }} />
                </div>
                <div className="db-bar-track">
                  <div className="db-bar-fill" style={{ width: visible ? `${(item.total_assists / max) * 100}%` : '0%', background: '#2196f3', transitionDelay: `${i * 50}ms` }} />
                </div>
              </div>
              <div style={{ fontSize: 11, minWidth: 60, textAlign: 'right', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <div style={{ color: '#00c853' }}>⚽ {item.total_goals}</div>
                <div style={{ color: '#2196f3' }}>🅰️ {item.total_assists}</div>
              </div>
            </div>
          </div>
        ))}
        {(!data || data.length === 0) && (
          <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '16px 0', textAlign: 'center' }}>Sem dados</div>
        )}
      </div>
    </div>
  );
}

// ── Heatmap (Overall por posição) ─────────────────────────────────────────────

function HeatmapPlaceholder() {
  return (
    <div className="db-chart-card" style={{ gridColumn: 'span 2' }}>
      <div className="db-chart-title">Overall Médio por Posição</div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {['Goleiro','Zagueiro','Lateral','Volante','Meia','Atacante'].map(pos => (
          <div key={pos} style={{ flex: '1 1 80px', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>{pos}</div>
            <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Weekly Highlight Card ─────────────────────────────────────────────────────

function WeeklyCard({ highlight, onNavigate }) {
  return (
    <div className="db-weekly-card">
      <div className="db-weekly-header">
        <span className="db-weekly-league">🏆 {highlight.league_name}</span>
        <span className="db-weekly-label">{highlight.week_label}</span>
      </div>
      {highlight.week_start && (
        <div className="db-weekly-dates">
          {new Date(highlight.week_start).toLocaleDateString('pt-BR')} → {new Date(highlight.week_end).toLocaleDateString('pt-BR')}
        </div>
      )}
      <div className="db-weekly-avatars">
        {(highlight.top_players ?? []).slice(0, 5).map((p, i) => (
          <Avatar key={p.id} src={p.image_path} alt={p.name} size={32} />
        ))}
        {highlight.player_count > 5 && (
          <div className="db-weekly-more">+{highlight.player_count - 5}</div>
        )}
      </div>
      <button className="db-weekly-btn" onClick={() => onNavigate && onNavigate(highlight.league_id)}>
        Ver lista completa <Ic.ChevronRight />
      </button>
    </div>
  );
}

// ── Award Row ─────────────────────────────────────────────────────────────────

function AwardRow({ award }) {
  const top3 = (award.entries ?? []).filter(e => e.position <= 3);
  return (
    <div className="db-award-row">
      <div className="db-award-meta">
        <span className="db-award-league">{award.league_name}</span>
        <span className="db-award-season">{award.season}</span>
        <span className="db-award-category">{categoryLabel(award.category)}</span>
      </div>
      <div className="db-award-players">
        {top3.map((e, i) => (
          <div key={i} className="db-award-player">
            <Avatar src={e.player_image} alt={e.player_name} size={24} />
            <span>{e.player_name}</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{e.stat_value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Recent Item ───────────────────────────────────────────────────────────────

function RecentItem({ item, radius }) {
  return (
    <div className="db-recent-item">
      <Avatar src={item.image_path} alt={item.name} size={32} radius={radius} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</div>
        {item.team_name && <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{item.team_name}</div>}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', flexShrink: 0 }}>{timeAgo(item.created_at)}</div>
    </div>
  );
}

// ── Section Wrapper ───────────────────────────────────────────────────────────

function Section({ icon, title, children }) {
  const ref = useRef(null);
  const visible = useIntersection(ref, 0.05);
  return (
    <section
      ref={ref}
      className="db-section"
      style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(28px)', transition: 'opacity 0.5s ease, transform 0.5s ease' }}
    >
      <div className="db-section-header">
        <span className="db-section-icon">{icon}</span>
        <h2 className="db-section-title">{title}</h2>
        <div className="db-section-line" />
      </div>
      {children}
    </section>
  );
}

// ── Dropdown ──────────────────────────────────────────────────────────────────

function Select({ value, onChange, options, placeholder }) {
  return (
    <div className="db-select-wrap">
      <select className="db-select" value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <span className="db-select-arrow"><Ic.ChevronDown /></span>
    </div>
  );
}

// ── Main Dashboard Page ───────────────────────────────────────────────────────

export default function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ leagues: [], seasons: [] });
  const [leagueId, setLeagueId] = useState(null);
  const [season, setSeason] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (leagueId) params.set('league_id', leagueId);
      if (season) params.set('season', season);
      const res = await fetch(`${API}?${params}`);
      const json = await res.json();
      setData(json);
      setLastUpdated(new Date());
    } catch {
      // keep previous data
    } finally {
      setLoading(false);
    }
  }, [leagueId, season]);

  // Load filters once
  useEffect(() => {
    fetch(`${API}/filters`)
      .then(r => r.json())
      .then(setFilters)
      .catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [autoRefresh, load]);

  const selectedLeague = leagueId
    ? filters.leagues.find(l => l.id === leagueId) ?? null
    : null;

  const sectionTitle = (base) =>
    selectedLeague ? `${base} — ${selectedLeague.name}` : base;

  const kpis = data?.kpis ?? {};

  const kpiItems = [
    { icon: '🏆', label: 'Ligas', value: kpis.leagues ?? 0, color: '#ffc107', page: 'leagues' },
    { icon: '🏟️', label: 'Times', value: kpis.teams ?? 0, color: '#2196f3', page: 'teams' },
    { icon: '👤', label: 'Jogadores', value: kpis.players ?? 0, color: '#00c853', page: 'players' },
    { icon: '👔', label: 'Técnicos', value: kpis.coaches ?? 0, color: '#9c27b0', page: 'coaches' },
    { icon: '⚽', label: 'Total de Gols', value: kpis.total_goals ?? 0, color: '#00c853' },
    { icon: '🅰️', label: 'Total de Assistências', value: kpis.total_assists ?? 0, color: '#2196f3' },
    { icon: '🌟', label: 'Destaques Semanais', value: kpis.weekly_highlights ?? 0, color: '#ff9800' },
    { icon: '🏅', label: 'Prêmios Entregues', value: kpis.awards ?? 0, color: '#e91e63' },
  ];

  const updatedText = lastUpdated
    ? `Atualizado ${timeAgo(lastUpdated)}`
    : 'Carregando...';

  return (
    <div className="db-page">

      {/* ── Dashboard Header ── */}
      <div className="db-header">
        <div>
          <h1 className="db-title">Visão Geral</h1>
          <div className="db-updated">{updatedText}</div>
        </div>
        <div className="db-controls">
          <SearchableSelect
            options={filters.leagues.map(l => ({
              value: l.id,
              label: l.name,
              icon: l.image_path
                ? <img src={resolveImg(l.image_path)} alt="" style={{ width: 18, height: 18, borderRadius: 4, objectFit: 'cover', verticalAlign: 'middle' }} />
                : null,
            }))}
            value={leagueId}
            onChange={setLeagueId}
            placeholder="Todas as ligas"
            emptyLabel="Todas as ligas"
          />
          <Select
            value={season}
            onChange={setSeason}
            options={filters.seasons.map(s => ({ value: s, label: s }))}
            placeholder="Todas as temporadas"
          />
          <label className="db-toggle">
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
            <span>Auto 30s</span>
          </label>
          <button className="db-refresh-btn" onClick={load} title="Atualizar" disabled={loading}>
            <span style={{ display: 'inline-block', animation: loading ? 'spin 1s linear infinite' : 'none' }}>
              <Ic.Refresh />
            </span>
          </button>
        </div>
      </div>

      {/* ── Filter context banner ── */}
      {selectedLeague && (
        <div className="db-filter-banner">
          {selectedLeague.image_path && (
            <img src={resolveImg(selectedLeague.image_path)} alt={selectedLeague.name} className="db-filter-banner-icon" />
          )}
          <span>
            Exibindo dados de <strong>{selectedLeague.name}</strong>
          </span>
          <button className="db-filter-banner-clear" onClick={() => setLeagueId(null)}>
            ✕ Limpar filtro
          </button>
        </div>
      )}

      {/* ── Section 1: KPIs ── */}
      <Section icon={<Ic.BarChart />} title="Métricas Principais">
        {loading ? (
          <div className="db-kpi-grid">
            {Array.from({ length: 8 }, (_, i) => <SkeletonKpi key={i} />)}
          </div>
        ) : (
          <div className="db-kpi-grid">
            {kpiItems.map((k, i) => (
              <KpiCard
                key={k.label}
                icon={k.icon}
                label={k.label}
                value={k.value}
                color={k.color}
                delay={i * 80}
                onClick={k.page ? () => onNavigate?.(k.page) : undefined}
              />
            ))}
          </div>
        )}
      </Section>

      {/* ── Section 2: Destaques ── */}
      <Section icon="⭐" title={sectionTitle('Destaques')}>
        {loading ? <SkeletonSection /> : (
          <div className="db-podiums-grid">
            <PodiumChart title={`🥇 ${sectionTitle('Top Artilheiros')}`} data={data?.top_scorers} statKey="total_goals" statIcon="⚽" />
            <PodiumChart title={`🥇 ${sectionTitle('Top Assistências')}`} data={data?.top_assists} statKey="total_assists" statIcon="🅰️" />
            <PodiumChart title={`🥇 ${sectionTitle('Top Goleiros')}`} data={data?.top_goalkeepers} statKey="goals_conceded" statIcon="gc 🧤" />
          </div>
        )}

        {/* Top times por títulos */}
        {!loading && data?.top_teams_by_titles?.length > 0 && (
          <div className="db-top-scroll-wrap">
            <div className="db-section-subtitle">🏆 Times com mais Títulos</div>
            <div className="db-top-scroll">
              {data.top_teams_by_titles.map(t => (
                <div key={t.id} className="db-top-card">
                  <Avatar src={t.image_path} alt={t.name} size={44} radius="10px" />
                  <div className="db-top-card-name">{t.name}</div>
                  <div className="db-top-card-stat">🏆 {t.title_count}</div>
                  <div className="db-top-card-sub">{t.league_count} liga{t.league_count !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top técnicos por títulos */}
        {!loading && data?.top_coaches_by_titles?.length > 0 && (
          <div className="db-top-scroll-wrap">
            <div className="db-section-subtitle">👔 Técnicos com mais Títulos</div>
            <div className="db-top-scroll">
              {data.top_coaches_by_titles.map(c => (
                <div key={c.id} className="db-top-card">
                  <Avatar src={c.image_path} alt={c.name} size={44} />
                  <div className="db-top-card-name">{c.name}</div>
                  <div className="db-top-card-stat">🏆 {c.title_count}</div>
                  <div className="db-top-card-sub">{c.league_count} liga{c.league_count !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top overall e potencial */}
        {!loading && (
          <div className="db-two-cols">
            <div>
              <div className="db-section-subtitle">🌟 Maior Overall</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(data?.top_players_by_overall ?? []).map(p => (
                  <div key={p.id} className="db-player-row">
                    <Avatar src={p.image_path} alt={p.name} size={32} />
                    <span className="db-player-name">{p.name}</span>
                    <span className="db-player-team">{p.team_name}</span>
                    <div style={{
                      display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
                      background: `${ovrColor(p.overall)}18`, border: `1.5px solid ${ovrColor(p.overall)}60`,
                      borderRadius: 6, padding: '2px 8px', minWidth: 40,
                    }}>
                      <span style={{ fontSize: 8, fontWeight: 700, color: ovrColor(p.overall) }}>OVR</span>
                      <span style={{ fontSize: 14, fontWeight: 900, color: ovrColor(p.overall) }}>{p.overall}</span>
                    </div>
                  </div>
                ))}
                {!data?.top_players_by_overall?.length && <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Sem dados</div>}
              </div>
            </div>
            <div>
              <div className="db-section-subtitle">🚀 Maior Potencial</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(data?.top_players_by_potential ?? []).map(p => (
                  <div key={p.id} className="db-player-row">
                    <Avatar src={p.image_path} alt={p.name} size={32} />
                    <span className="db-player-name">{p.name}</span>
                    <span className="db-player-team">{p.team_name}</span>
                    <div style={{
                      display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
                      background: `${ovrColor(p.potential)}18`, border: `1.5px solid ${ovrColor(p.potential)}60`,
                      borderRadius: 6, padding: '2px 8px', minWidth: 40,
                    }}>
                      <span style={{ fontSize: 8, fontWeight: 700, color: ovrColor(p.potential) }}>POT</span>
                      <span style={{ fontSize: 14, fontWeight: 900, color: ovrColor(p.potential) }}>{p.potential}</span>
                    </div>
                  </div>
                ))}
                {!data?.top_players_by_potential?.length && <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Sem dados</div>}
              </div>
            </div>
          </div>
        )}
      </Section>

      {/* ── Section 3: Gráficos ── */}
      <Section icon={<Ic.BarChart />} title={sectionTitle('Gráficos e Rankings')}>
        {loading ? <SkeletonSection /> : (
          <div className="db-charts-grid">
            {!leagueId && (
              <BarChart
                title="⚽ Gols por Liga"
                data={data?.goals_by_league}
                nameKey="name"
                valueKey="total_goals"
                color="var(--accent)"
              />
            )}
            <BarChart
              title="👥 Times com mais Jogadores"
              data={data?.teams_by_player_count}
              nameKey="name"
              valueKey="player_count"
              color="#2196f3"
            />
            <DonutChart
              title="📍 Jogadores por Posição"
              data={data?.players_by_position}
            />
            <GroupedBarChart
              title="⚽🅰️ Gols vs Assistências por Temporada"
              data={data?.goals_vs_assists_by_season}
            />
            <LineChart
              title="📈 Evolução de Cadastros (últimos 6 meses)"
              data={data?.registrations_over_time}
              lines={[
                { key: 'leagues', label: 'Ligas' },
                { key: 'teams', label: 'Times' },
                { key: 'players', label: 'Jogadores' },
                { key: 'coaches', label: 'Técnicos' },
              ]}
            />
          </div>
        )}
      </Section>

      {/* ── Section 4: Melhores da Semana ── */}
      {(loading || data?.latest_weekly_highlights?.length > 0) && (
        <Section icon="🌟" title={sectionTitle('Melhores da Semana')}>
          {loading ? <SkeletonSection /> : (
            <div className="db-weekly-grid">
              {data.latest_weekly_highlights.map(h => (
                <WeeklyCard
                  key={h.id}
                  highlight={h}
                  onNavigate={id => onNavigate?.('leagues', id)}
                />
              ))}
            </div>
          )}
        </Section>
      )}

      {/* ── Section 5: Prêmios Recentes ── */}
      {(loading || data?.latest_awards?.length > 0) && (
        <Section icon={<Ic.Medal />} title="Prêmios Recentes">
          {loading ? <SkeletonSection /> : (
            <div className="db-awards-list">
              {data.latest_awards.map(a => (
                <AwardRow key={a.id} award={a} />
              ))}
            </div>
          )}
        </Section>
      )}

      {/* ── Section 6: Atividade Recente ── */}
      <Section icon="🕐" title="Atividade Recente">
        {loading ? <SkeletonSection /> : (
          <div className="db-recent-grid">
            <div className="db-recent-col">
              <div className="db-recent-col-title">🏆 Ligas</div>
              {(data?.recent_leagues ?? []).map(item => <RecentItem key={item.id} item={item} radius="8px" />)}
            </div>
            <div className="db-recent-col">
              <div className="db-recent-col-title">🏟️ Times</div>
              {(data?.recent_teams ?? []).map(item => <RecentItem key={item.id} item={item} radius="8px" />)}
            </div>
            <div className="db-recent-col">
              <div className="db-recent-col-title">👤 Jogadores</div>
              {(data?.recent_players ?? []).map(item => <RecentItem key={item.id} item={item} radius="50%" />)}
            </div>
            <div className="db-recent-col">
              <div className="db-recent-col-title">👔 Técnicos</div>
              {(data?.recent_coaches ?? []).map(item => <RecentItem key={item.id} item={item} radius="50%" />)}
            </div>
          </div>
        )}
      </Section>

    </div>
  );
}
