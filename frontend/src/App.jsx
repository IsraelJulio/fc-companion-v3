import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import CoachesPage from './CoachesPage.jsx';
import DashboardPage from './DashboardPage.jsx';
import ImportModal from './components/ImportModal.jsx';
import SearchableSelect from './components/SearchableSelect.jsx';

const API_LEAGUES = '/api/leagues';
const API_TEAMS = '/api/teams';
const API_PLAYERS = '/api/players';
const UPLOADS = '/uploads/';

// ── Utilities ─────────────────────────────────────────────────────────────────

function useCountUp(target, duration = 500) {
  const [value, setValue] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    if (prev.current === target) return;
    const start = prev.current;
    const diff = target - start;
    const startTime = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setValue(Math.round(start + diff * progress));
      if (progress >= 1) { clearInterval(timer); prev.current = target; }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return value;
}

function Toast({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div onClick={onDismiss} style={{
      position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
      background: 'var(--bg-surface)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 500,
      boxShadow: '0 4px 20px rgba(0,0,0,0.4)', zIndex: 9999,
      color: 'var(--text)', cursor: 'pointer', maxWidth: 420, textAlign: 'center',
      animation: 'cardEnter 0.25s ease',
    }}>
      {message}
    </div>
  );
}

// ── SVG Icon set ─────────────────────────────────────────────────────────────
const Ic = {
  Grid: () => (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
      <rect x="0" y="0" width="6.5" height="6.5" rx="1.5" />
      <rect x="8.5" y="0" width="6.5" height="6.5" rx="1.5" />
      <rect x="0" y="8.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="8.5" y="8.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  ),
  List: () => (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
      <rect x="0" y="1" width="15" height="2.5" rx="1.25" />
      <rect x="0" y="6.25" width="15" height="2.5" rx="1.25" />
      <rect x="0" y="11.5" width="15" height="2.5" rx="1.25" />
    </svg>
  ),
  Sun: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ),
  Moon: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  Plus: () => (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <line x1="6.5" y1="0" x2="6.5" y2="13" /><line x1="0" y1="6.5" x2="13" y2="6.5" />
    </svg>
  ),
  Search: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Edit: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Trash: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Globe: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  ),
  Calendar: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  Camera: () => (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  ),
  Warning: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Shield: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Trophy: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  ),
  MapPin: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Unlink: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      <line x1="4" y1="4" x2="20" y2="20" />
    </svg>
  ),
  ChevronDown: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  Users: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Person: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Sort: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="15" y2="12" /><line x1="3" y1="18" x2="9" y2="18" />
    </svg>
  ),
  Clipboard: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <line x1="9" y1="12" x2="15" y2="12" /><line x1="9" y1="16" x2="13" y2="16" />
    </svg>
  ),
  Star: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  DragHandle: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
    </svg>
  ),
  Link: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
  Upload: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function getInitialTheme() {
  const saved = localStorage.getItem('fc-theme');
  if (saved) return saved;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function addRipple(e) {
  const btn = e.currentTarget;
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = e.clientX - rect.left - size / 2;
  const y = e.clientY - rect.top - size / 2;
  const el = document.createElement('span');
  el.className = 'ripple';
  el.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
  btn.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

function placementLabel(p) {
  if (!p) return null;
  if (p === 1) return '🥇 1º lugar';
  if (p === 2) return '🥈 2º lugar';
  if (p === 3) return '🥉 3º lugar';
  return `${p}º lugar`;
}

// ── Shared Components ─────────────────────────────────────────────────────────

function Background() {
  return (
    <>
      <div className="bg-mesh" aria-hidden="true">
        <div className="bg-blob bg-blob-1" />
        <div className="bg-blob bg-blob-2" />
        <div className="bg-blob bg-blob-3" />
      </div>
      <div className="bg-grain" aria-hidden="true" />
    </>
  );
}

function SkeletonCard() {
  return (
    <div className="skel-card">
      <div className="skeleton skel-img" />
      <div className="skel-body">
        <div className="skeleton skel-line" style={{ width: '72%', height: 18, marginBottom: 14 }} />
        <div className="skeleton skel-line" style={{ width: '52%' }} />
        <div className="skeleton skel-line" style={{ width: '38%' }} />
      </div>
    </div>
  );
}

function SkeletonPlayerCard() {
  return (
    <div className="skel-player-card">
      <div className="skeleton skel-player-img" />
      <div className="skel-player-body">
        <div className="skeleton skel-line" style={{ width: '65%', height: 14 }} />
      </div>
    </div>
  );
}

// ── OvrBadge ─────────────────────────────────────────────────────────────────

function ovrColor(v) {
  if (v == null) return '#888';
  if (v >= 90) return '#00c853';
  if (v >= 80) return '#8bc34a';
  if (v >= 70) return '#ffc107';
  if (v >= 60) return '#ff9800';
  return '#f44336';
}

function OvrBadge({ value, size = 'md', label = 'OVR' }) {
  const color = ovrColor(value);
  const fontSize = size === 'lg' ? 28 : size === 'sm' ? 12 : 18;
  const pad = size === 'lg' ? '10px 14px' : size === 'sm' ? '2px 7px' : '5px 10px';
  return (
    <div style={{
      display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
      background: `${color}18`, border: `1.5px solid ${color}60`,
      borderRadius: 8, padding: pad, minWidth: size === 'lg' ? 60 : size === 'sm' ? 32 : 44,
    }}>
      <span style={{ fontSize: 9, fontWeight: 700, color: color, letterSpacing: '0.08em', lineHeight: 1 }}>{label}</span>
      <span style={{ fontSize, fontWeight: 900, color: color, lineHeight: 1.1 }}>{value ?? '—'}</span>
    </div>
  );
}

function PotArrow({ overall, potential }) {
  if (potential == null || overall == null) return null;
  if (potential > overall) return <span style={{ color: '#00c853', fontWeight: 700 }}>↑</span>;
  if (potential < overall) return <span style={{ color: '#f44336', fontWeight: 700 }}>↓</span>;
  return <span style={{ color: '#888', fontWeight: 700 }}>→</span>;
}

// ── ChipInput ─────────────────────────────────────────────────────────────────

function ChipInput({ value = [], onChange, suggestions = [], placeholder }) {
  const [input, setInput] = useState('');
  const [showSug, setShowSug] = useState(false);
  const inputRef = useRef(null);

  const filtered = suggestions.filter(
    s => s.toLowerCase().includes(input.toLowerCase()) && !value.includes(s)
  );

  const addChip = (chip) => {
    const trimmed = chip.trim();
    if (!trimmed || value.includes(trimmed)) { setInput(''); return; }
    onChange([...value, trimmed]);
    setInput('');
    setShowSug(false);
    inputRef.current?.focus();
  };

  const removeChip = (chip) => onChange(value.filter(v => v !== chip));

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (input.trim()) addChip(input);
    } else if (e.key === 'Backspace' && !input && value.length) {
      removeChip(value[value.length - 1]);
    }
  };

  return (
    <div
      style={{
        display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center',
        background: 'var(--bg-surface)', border: '1px solid var(--border)',
        borderRadius: 8, padding: '6px 10px', minHeight: 40, cursor: 'text', position: 'relative',
      }}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map(chip => (
        <span key={chip} style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          background: 'rgba(0,200,83,0.15)', border: '1px solid rgba(0,200,83,0.35)',
          borderRadius: 20, padding: '2px 8px', fontSize: 12, fontWeight: 600, color: 'var(--text)',
        }}>
          {chip}
          <button type="button" onClick={() => removeChip(chip)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 1, color: 'var(--text-secondary)', fontSize: 13 }}>×</button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={e => { setInput(e.target.value); setShowSug(true); }}
        onKeyDown={handleKey}
        onFocus={() => setShowSug(true)}
        onBlur={() => setTimeout(() => setShowSug(false), 150)}
        placeholder={value.length ? '' : placeholder}
        style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 13, color: 'var(--text)', minWidth: 100, flex: 1 }}
      />
      {showSug && input && filtered.length > 0 && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          borderRadius: 8, marginTop: 4, boxShadow: '0 4px 16px rgba(0,0,0,0.3)', overflow: 'hidden',
        }}>
          {filtered.slice(0, 8).map(s => (
            <div key={s} onMouseDown={() => addChip(s)} style={{
              padding: '8px 12px', fontSize: 13, cursor: 'pointer',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-surface-2)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              {s}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const POSITION_SUGGESTIONS = [
  'Goleiro', 'Lateral Direito', 'Lateral Esquerdo', 'Zagueiro',
  'Volante', 'Meia', 'Meia Atacante', 'Ponta Direita', 'Ponta Esquerda',
  'Centroavante', 'Atacante',
];

const SKILL_SUGGESTIONS = [
  'Drible', 'Finalização', 'Velocidade', 'Força', 'Cabeceio', 'Passe',
  'Visão de Jogo', 'Marcação', 'Posicionamento', 'Liderança',
  'Chute de Longa Distância', 'Jogadas Aéreas', 'Penalti',
];

const imgSrc = (src) => /^https?:\/\//.test(src) || src?.startsWith('data:') ? src : `${UPLOADS}${src}`;

const FB_PERSON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23222'/%3E%3Ccircle cx='50' cy='35' r='18' fill='%23555'/%3E%3Cellipse cx='50' cy='85' rx='30' ry='22' fill='%23555'/%3E%3C/svg%3E";
const FB_BALL  = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23222'/%3E%3Ccircle cx='50' cy='50' r='32' fill='%23555'/%3E%3C/svg%3E";
const FB_BADGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23222'/%3E%3Cpath d='M50 15L80 28L80 55C80 72 65 84 50 90C35 84 20 72 20 55L20 28Z' fill='%23555'/%3E%3C/svg%3E";

function useSafeImg(src, fallback) {
  const [currentSrc, setCurrentSrc] = useState(src || fallback);
  const guardRef = useRef(false);
  const handleError = useCallback(() => {
    if (guardRef.current) return;
    guardRef.current = true;
    setCurrentSrc(fallback);
  }, [fallback]);
  const resolved = currentSrc ? imgSrc(currentSrc) : fallback;
  return { resolved, handleError };
}

function CardImage({ src, alt, className }) {
  const { resolved, handleError } = useSafeImg(src, FB_BALL);
  if (!src) return <div className="card-img-placeholder">⚽</div>;
  return <img src={resolved} alt={alt} className={className} onError={handleError} />;
}

function TeamCrest({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_BADGE);
  if (!src) return <div className="crest-placeholder">🛡️</div>;
  return <img src={resolved} alt={alt} className="crest-img" onError={handleError} />;
}

function ListThumb({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_BALL);
  if (!src) return <div className="list-thumb-placeholder">⚽</div>;
  return <img src={resolved} alt={alt} className="list-thumb" onError={handleError} />;
}

function TeamListThumb({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_BADGE);
  if (!src) return <div className="list-thumb-placeholder" style={{ borderRadius: 8 }}>🛡️</div>;
  return (
    <img
      src={resolved}
      alt={alt}
      className="list-thumb"
      style={{ borderRadius: 8, objectFit: 'contain', background: 'var(--bg-surface-2)' }}
      onError={handleError}
    />
  );
}

function PlayerPhoto({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_PERSON);
  if (!src) return <div className="player-card-photo-placeholder">👤</div>;
  return <img src={resolved} alt={alt} className="player-card-photo" onError={handleError} />;
}

function PlayerListThumb({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_PERSON);
  if (!src) return <div className="player-list-placeholder">👤</div>;
  return <img src={resolved} alt={alt} className="player-list-thumb" onError={handleError} />;
}

function HighlightPhoto({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_PERSON);
  if (!src) return <div className="highlight-photo-placeholder">👤</div>;
  return <img src={resolved} alt={alt} className="highlight-photo" onError={handleError} />;
}

function TeamBadge({ name, image }) {
  const { resolved, handleError } = useSafeImg(image || null, FB_BADGE);
  if (!name) {
    return (
      <span className="league-badge no-league">
        <Ic.Unlink /> Sem time
      </span>
    );
  }
  return (
    <span className="league-badge" title={name}>
      {image
        ? <img src={resolved} alt="" width={14} height={14} className="badge-logo" onError={handleError} />
        : <span className="badge-logo-placeholder" />}
      <span className="badge-text">{name}</span>
    </span>
  );
}

// ── League Components ─────────────────────────────────────────────────────────

function LatestChampionBadge({ name, image, season }) {
  if (!name) return (
    <span style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
      Sem campeão registrado
    </span>
  );
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: 'linear-gradient(135deg, #b8860b, #ffd700, #b8860b)',
      color: '#3b2800', borderRadius: 20, padding: '3px 9px',
      fontSize: 11, fontWeight: 700, boxShadow: '0 1px 6px rgba(255,215,0,0.4)',
    }}>
      🏆
      {image
        ? <img src={imgSrc(image)} alt="" width={13} height={13} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
        : null}
      {name}{season ? ` (${season})` : ''}
    </span>
  );
}

function LeagueCard({ league, index, exiting, onEdit, onDelete, onViewTeams, onProfile, onHighlights }) {
  return (
    <article
      className={`card${exiting ? ' exiting' : ''}`}
      style={{ '--delay': `${index * 55}ms`, cursor: onProfile ? 'pointer' : undefined }}
      onClick={() => onProfile?.(league.id)}
    >
      <div className="card-img-wrapper">
        <CardImage src={league.image_path} alt={league.name} className="card-img" />
        <div className="card-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar liga" onClick={() => onEdit(league)}>
            <Ic.Edit />
          </button>
          <button className="card-action-btn del" title="Excluir liga" onClick={() => onDelete(league)}>
            <Ic.Trash />
          </button>
        </div>
        {(league.highlight_count || 0) > 0 && (
          <div style={{ position: 'absolute', top: 8, left: 8, background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', borderRadius: 20, padding: '2px 8px', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
            🌟 {league.highlight_count}
          </div>
        )}
      </div>
      <div className="card-body">
        <div className="card-name" title={league.name}>{league.name}</div>
        <div className="card-meta">
          {league.country && (
            <span className="card-meta-item"><Ic.Globe />{league.country}</span>
          )}
          {league.season && (
            <span className="card-meta-item"><Ic.Calendar />{league.season}</span>
          )}
        </div>
        <div style={{ marginBottom: 8 }}>
          <LatestChampionBadge
            name={league.latest_champion_name}
            image={league.latest_champion_image}
            season={league.latest_champion_season}
          />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="card-teams-btn"
            onClick={e => { e.stopPropagation(); onViewTeams(league.id); }}
            title="Ver times desta liga"
            style={{ cursor: 'pointer' }}
          >
            <Ic.Users /> {league.team_count || 0} times
          </button>
          {(league.season_count || 0) > 0 && (
            <span className="card-teams-btn" style={{ cursor: 'default' }}>
              <Ic.Calendar /> {league.season_count} temp.
            </span>
          )}
          {(league.highlight_count || 0) > 0 && (
            <button
              className="card-teams-btn"
              onClick={e => { e.stopPropagation(); onHighlights?.(league.id); }}
              title="Ver Melhores da Semana"
              style={{ cursor: 'pointer', color: '#a855f7' }}
            >
              🌟 {league.latest_highlight?.week_label || `${league.highlight_count} semanas`}
            </button>
          )}
          {(league.award_seasons?.length || 0) > 0 && (
            <button
              className="card-teams-btn"
              onClick={e => { e.stopPropagation(); onProfile?.(league.id, 'premios'); }}
              title="Ver Prêmios"
              style={{ cursor: 'pointer', color: '#f59e0b' }}
            >
              🏅 {league.award_seasons.length} temp.
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function LeagueRow({ league, index, exiting, onEdit, onDelete, onViewTeams, onProfile, onHighlights }) {
  return (
    <tr
      style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease', cursor: onProfile ? 'pointer' : undefined }}
      onClick={() => onProfile?.(league.id)}
    >
      <td className="list-thumb-cell">
        <ListThumb src={league.image_path} alt={league.name} />
      </td>
      <td>
        <span className="list-name">{league.name}</span>
        {(league.highlight_count || 0) > 0 && (
          <span style={{ marginLeft: 6, fontSize: 11, color: '#a855f7' }} title={`${league.highlight_count} semanas de destaque`}>🌟{league.highlight_count}</span>
        )}
        {(league.award_seasons?.length || 0) > 0 && (
          <span style={{ marginLeft: 6, fontSize: 11, color: '#f59e0b' }} title={`${league.award_seasons.length} temporadas com prêmios`}>🏅{league.award_seasons.length}</span>
        )}
      </td>
      <td><span className="list-muted">{league.country || '—'}</span></td>
      <td><span className="list-muted">{league.season || '—'}</span></td>
      <td>
        <LatestChampionBadge
          name={league.latest_champion_name}
          image={league.latest_champion_image}
          season={league.latest_champion_season}
        />
      </td>
      <td>
        <button
          className="card-teams-btn"
          onClick={e => { e.stopPropagation(); onViewTeams(league.id); }}
          title="Ver times"
        >
          <Ic.Users /> {league.team_count || 0}
        </button>
      </td>
      <td>
        <div className="list-actions" onClick={e => e.stopPropagation()}>
          {(league.highlight_count || 0) > 0 && (
            <button className="card-action-btn" title="Melhores da Semana" style={{ color: '#a855f7' }}
              onClick={() => onHighlights?.(league.id)}>
              🌟
            </button>
          )}
          <button className="card-action-btn edit" title="Editar" onClick={() => onEdit(league)}>
            <Ic.Edit />
          </button>
          <button className="card-action-btn del" title="Excluir" onClick={() => onDelete(league)}>
            <Ic.Trash />
          </button>
        </div>
      </td>
    </tr>
  );
}

function LeagueModal({ league, onClose, onSave }) {
  const [form, setForm] = useState({
    name: league?.name ?? '',
    country: league?.country ?? '',
    season: league?.season ?? '',
    image: null,
  });
  const [preview, setPreview] = useState(league?.image_path ? imgSrc(league.image_path) : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm(f => ({ ...f, image: file }));
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('O nome da liga é obrigatório.'); return; }
    setSaving(true);
    setError('');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('country', form.country.trim());
    fd.append('season', form.season.trim());
    if (form.image) fd.append('image', form.image);
    try {
      await onSave(fd, league?.id);
      onClose();
    } catch {
      setError('Erro ao salvar. Tente novamente.');
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <h2 className="modal-title" id="modal-title">{league ? 'Editar Liga' : 'Nova Liga'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fechar"><Ic.X /></button>
        </div>
        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="img-upload">
            <input type="file" accept="image/*" onChange={handleFile} aria-label="Imagem da liga" />
            {preview ? (
              <>
                <img src={preview} className="img-preview" alt="Pré-visualização" />
                <div className="img-preview-overlay"><Ic.Camera /> Trocar imagem</div>
              </>
            ) : (
              <div className="img-upload-placeholder">
                <span className="up-icon"><Ic.Camera /></span>
                <span className="up-label">Clique para adicionar imagem</span>
                <span className="up-hint">PNG, JPG, WebP — máx. 5 MB</span>
              </div>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="lg-name">Nome da Liga *</label>
            <input id="lg-name" className="form-input" value={form.name} onChange={set('name')} placeholder="Ex: Premier League" autoFocus />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="lg-country">País</label>
              <input id="lg-country" className="form-input" value={form.country} onChange={set('country')} placeholder="Ex: Inglaterra" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="lg-season">Temporada</label>
              <input id="lg-season" className="form-input" value={form.season} onChange={set('season')} placeholder="Ex: 2023/24" />
            </div>
          </div>
          {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={saving} onClick={addRipple}>
              <Ic.Plus />{saving ? 'Salvando…' : league ? 'Salvar alterações' : 'Adicionar liga'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ item, itemLabel, onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
        <div className="modal-body" style={{ padding: '36px 28px 28px', textAlign: 'center' }}>
          <div className="del-icon-wrap"><Ic.Warning /></div>
          <h2 className="del-title" id="del-title">Excluir {itemLabel}</h2>
          <p className="del-desc">
            Tem certeza que deseja excluir{' '}
            <span className="del-name">{item.name}</span>?{' '}
            Esta ação não pode ser desfeita.
          </p>
          <div className="modal-footer" style={{ justifyContent: 'center' }}>
            <button className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn-danger" onClick={onConfirm}>Sim, excluir</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Dropdown Components ───────────────────────────────────────────────────────

function LeagueSelectDropdown({ leagues, value, onChange, placeholder = 'Nenhuma liga' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = value != null ? leagues.find(l => l.id === value) : null;

  return (
    <div className="league-select" ref={ref}>
      <button
        type="button"
        className="league-select-trigger"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? (
          <>
            {selected.image_path
              ? <img src={imgSrc(selected.image_path)} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} />
              : <span className="league-no-logo" />}
            <span style={{ flex: 1, textAlign: 'left' }}>{selected.name}</span>
          </>
        ) : (
          <span style={{ flex: 1, textAlign: 'left', color: 'var(--text-secondary)' }}>{placeholder}</span>
        )}
        <span style={{ marginLeft: 'auto', opacity: 0.5 }}><Ic.ChevronDown /></span>
      </button>
      {open && (
        <div className="league-select-dropdown" role="listbox">
          <div
            className={`league-select-option${value == null ? ' selected' : ''}`}
            role="option"
            aria-selected={value == null}
            onClick={() => { onChange(null); setOpen(false); }}
          >
            <span className="league-no-logo" />
            <span>{placeholder}</span>
          </div>
          {leagues.map(l => (
            <div
              key={l.id}
              className={`league-select-option${value === l.id ? ' selected' : ''}`}
              role="option"
              aria-selected={value === l.id}
              onClick={() => { onChange(l.id); setOpen(false); }}
            >
              {l.image_path
                ? <img src={imgSrc(l.image_path)} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} />
                : <span className="league-no-logo" />}
              <span>{l.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TeamSelectDropdown({ teams, value, onChange, placeholder = 'Sem time' }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open) { setSearch(''); setTimeout(() => searchRef.current?.focus(), 50); }
  }, [open]);

  const selected = value != null ? teams.find(t => t.id === value) : null;
  const filtered = search.trim()
    ? teams.filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
    : teams;

  return (
    <div className="league-select" ref={ref}>
      <button
        type="button"
        className="league-select-trigger"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? (
          <>
            {selected.image_path
              ? <img src={imgSrc(selected.image_path)} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} style={{ borderRadius: 3, objectFit: 'contain' }} />
              : <span className="league-no-logo" />}
            <span style={{ flex: 1, textAlign: 'left' }}>{selected.name}</span>
          </>
        ) : (
          <span style={{ flex: 1, textAlign: 'left', color: 'var(--text-secondary)' }}>{placeholder}</span>
        )}
        <span style={{ marginLeft: 'auto', opacity: 0.5 }}><Ic.ChevronDown /></span>
      </button>
      {open && (
        <div className="league-select-dropdown" role="listbox">
          <div style={{ padding: '6px 8px', borderBottom: '1px solid var(--border)' }}>
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar time…"
              style={{
                width: '100%', boxSizing: 'border-box',
                background: 'var(--bg-surface-3)', border: '1px solid var(--border)',
                borderRadius: 6, padding: '5px 8px', fontSize: 12,
                color: 'var(--text-primary)', outline: 'none',
              }}
              onClick={e => e.stopPropagation()}
            />
          </div>
          <div
            className={`league-select-option${value == null ? ' selected' : ''}`}
            role="option"
            aria-selected={value == null}
            onClick={() => { onChange(null); setOpen(false); }}
          >
            <span className="league-no-logo" />
            <span>{placeholder}</span>
          </div>
          {filtered.length === 0 && (
            <div style={{ padding: '8px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
              Nenhum time encontrado
            </div>
          )}
          {filtered.map(t => (
            <div
              key={t.id}
              className={`league-select-option${value === t.id ? ' selected' : ''}`}
              role="option"
              aria-selected={value === t.id}
              onClick={() => { onChange(t.id); setOpen(false); }}
            >
              {t.image_path
                ? <img src={imgSrc(t.image_path)} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} style={{ borderRadius: 3, objectFit: 'contain' }} />
                : <span className="league-no-logo" />}
              <span>{t.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Team Components ───────────────────────────────────────────────────────────

function TeamCard({ team, index, exiting, onEdit, onDelete, onViewPlayers, onProfile }) {
  const leagues = team.leagues || [];
  const isChampion = leagues.some(l => l.champion);
  return (
    <article
      className={`card${exiting ? ' exiting' : ''}`}
      style={{ '--delay': `${index * 55}ms`, cursor: onProfile ? 'pointer' : 'default' }}
      onClick={() => onProfile?.(team.id)}
    >
      <div className="team-crest-wrapper">
        <TeamCrest src={team.image_path} alt={team.name} />
        <div className="card-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar time" onClick={() => onEdit(team)}>
            <Ic.Edit />
          </button>
          <button className="card-action-btn del" title="Excluir time" onClick={() => onDelete(team)}>
            <Ic.Trash />
          </button>
        </div>
        {isChampion && (
          <div style={{ position: 'absolute', top: 8, left: 8, fontSize: 16, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.6))' }} title="Campeão">🏆</div>
        )}
      </div>
      <div className="card-body">
        <div className="card-name" title={team.name}>{team.name}</div>
        <div className="card-meta">
          {team.country && <span className="card-meta-item"><Ic.Globe />{team.country}</span>}
          {team.founded_year && <span className="card-meta-item"><Ic.Calendar />{team.founded_year}</span>}
        </div>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
          {leagues.length > 0 && (
            <span className="card-teams-btn" style={{ cursor: 'default' }}>
              <Ic.Trophy /> {leagues.length} {leagues.length === 1 ? 'liga' : 'ligas'}
            </span>
          )}
          <button
            className="card-teams-btn"
            onClick={e => { e.stopPropagation(); onViewPlayers(team.id); }}
            title="Ver jogadores deste time"
          >
            <Ic.Person /> {team.player_count || 0} jogadores
          </button>
        </div>
      </div>
    </article>
  );
}

function TeamRow({ team, index, exiting, onEdit, onDelete, onViewPlayers, onProfile }) {
  const leagues = team.leagues || [];
  const isChampion = leagues.some(l => l.champion);
  return (
    <tr style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease', cursor: 'pointer' }} onClick={() => onProfile?.(team.id)}>
      <td className="list-thumb-cell">
        <TeamListThumb src={team.image_path} alt={team.name} />
      </td>
      <td>
        <span className="list-name">{team.name}</span>
        {isChampion && <span style={{ marginLeft: 6 }} title="Campeão">🏆</span>}
      </td>
      <td><span className="list-muted">{team.country || '—'}</span></td>
      <td><span className="list-muted">{team.founded_year || '—'}</span></td>
      <td><span className="list-muted">{leagues.length > 0 ? `${leagues.length} liga${leagues.length !== 1 ? 's' : ''}` : '—'}</span></td>
      <td>
        <button className="card-teams-btn" onClick={e => { e.stopPropagation(); onViewPlayers(team.id); }} title="Ver jogadores">
          <Ic.Person /> {team.player_count || 0}
        </button>
      </td>
      <td>
        <div className="list-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar" onClick={() => onEdit(team)}>
            <Ic.Edit />
          </button>
          <button className="card-action-btn del" title="Excluir" onClick={() => onDelete(team)}>
            <Ic.Trash />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ── Team League History (inside TeamModal) ─────────────────────────────────

function TeamLeagueHistoryForm({ teamId, leagues, usedKeys, entry, onSave, onCancel }) {
  const available = entry
    ? leagues
    : leagues.filter(l => !usedKeys.some(k => k.leagueId === l.id));

  const [form, setForm] = useState({
    league_id: entry?.league_id ?? null,
    season: entry?.season ?? '',
    placement: entry?.placement ?? '',
    champion: entry?.champion ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!entry && !form.league_id) { setError('Selecione uma liga.'); return; }
    setSaving(true);
    setError('');
    setWarning('');
    try {
      const body = {
        season: form.season.trim() || null,
        placement: form.placement !== '' ? parseInt(form.placement) : null,
        champion: form.champion,
      };
      let res;
      if (entry) {
        res = await fetch(`/api/teams/${teamId}/leagues/${entry.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
      } else {
        body.league_id = form.league_id;
        res = await fetch(`/api/teams/${teamId}/leagues`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
      }
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erro ao salvar.'); setSaving(false); return; }
      if (data.warning) setWarning(data.warning);
      await onSave();
    } catch {
      setError('Erro ao salvar. Tente novamente.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ background: 'var(--bg-surface-2)', borderRadius: 10, padding: 14, marginTop: 10 }}>
      {entry ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-surface-3)', borderRadius: 8, fontSize: 13, marginBottom: 10 }}>
          {entry.league_image
            ? <img src={imgSrc(entry.league_image)} alt="" width={16} height={16} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
            : null}
          <span>{entry.league_name}</span>
        </div>
      ) : (
        <div className="form-group" style={{ marginBottom: 10 }}>
          <label className="form-label">Liga</label>
          <LeagueSelectDropdown leagues={available} value={form.league_id} onChange={id => setForm(f => ({ ...f, league_id: id }))} />
        </div>
      )}
      <div className="form-row" style={{ marginBottom: 10 }}>
        <div className="form-group">
          <label className="form-label" htmlFor="tlh-season">Temporada</label>
          <input id="tlh-season" className="form-input" value={form.season} onChange={set('season')} placeholder="Ex: 2023/24" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="tlh-placement">Colocação</label>
          <input id="tlh-placement" className="form-input" type="number" min="1" value={form.placement} onChange={set('placement')} placeholder="Ex: 1" />
        </div>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 10, cursor: 'pointer' }}>
        <input type="checkbox" checked={form.champion} onChange={e => setForm(f => ({ ...f, champion: e.target.checked }))} />
        🏆 Foi campeão nesta liga/temporada
      </label>
      {warning && <p style={{ color: '#b8860b', fontSize: 12, marginBottom: 8 }}>{warning}</p>}
      {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 8 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn-primary" disabled={saving} style={{ fontSize: 12, padding: '6px 14px' }}>
          {saving ? 'Salvando…' : entry ? 'Atualizar' : 'Adicionar'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel} style={{ fontSize: 12, padding: '6px 14px' }}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function TeamLeagueHistoryTab({ team, leagues, onChanged }) {
  const [history, setHistory] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/teams/${team.id}/leagues`);
    const data = await res.json();
    setHistory(Array.isArray(data) ? data : []);
    onChanged();
  }, [team.id, onChanged]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleDelete = async (historyId) => {
    await fetch(`/api/teams/${team.id}/leagues/${historyId}`, { method: 'DELETE' });
    await refresh();
  };

  const usedKeys = history.map(h => ({ leagueId: h.league_id, season: h.season }));

  return (
    <div>
      {history.length === 0 && !showForm && (
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>
          Este time ainda não participou de nenhuma liga.
        </p>
      )}
      {history.map(h => (
        <div key={h.id} style={{
          display: 'flex', flexDirection: 'column', gap: 4,
          background: 'var(--bg-surface-2)', borderRadius: 10, padding: '10px 12px', marginBottom: 8,
        }}>
          {editEntry?.id === h.id ? (
            <TeamLeagueHistoryForm
              teamId={team.id}
              leagues={leagues}
              usedKeys={usedKeys}
              entry={h}
              onSave={async () => { setEditEntry(null); await refresh(); }}
              onCancel={() => setEditEntry(null)}
            />
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {h.league_image
                    ? <img src={imgSrc(h.league_image)} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
                    : <span style={{ width: 20, height: 20, background: 'var(--bg-surface-3)', borderRadius: 3, display: 'inline-block' }} />}
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{h.league_name}</span>
                  {h.season && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{h.season}</span>}
                  {h.champion && (
                    <span style={{ fontSize: 11, background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 7px', fontWeight: 700 }}>
                      🏆 Campeão
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="card-action-btn edit" title="Editar" onClick={() => { setShowForm(false); setEditEntry(h); }}>
                    <Ic.Edit />
                  </button>
                  <button className="card-action-btn del" title="Remover" onClick={() => handleDelete(h.id)}>
                    <Ic.Trash />
                  </button>
                </div>
              </div>
              {h.placement && (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', paddingLeft: 28 }}>
                  {placementLabel(h.placement)}
                </div>
              )}
            </>
          )}
        </div>
      ))}

      {showForm && !editEntry && (
        <TeamLeagueHistoryForm
          teamId={team.id}
          leagues={leagues}
          usedKeys={usedKeys}
          entry={null}
          onSave={async () => { setShowForm(false); await refresh(); }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {!showForm && !editEntry && (
        <button className="btn-secondary" style={{ fontSize: 12, marginTop: 4 }} onClick={() => setShowForm(true)}>
          <Ic.Plus /> Adicionar Liga
        </button>
      )}
    </div>
  );
}

function TeamModal({ team, leagues, onClose, onSave, onHistoryChange }) {
  const [activeTab, setActiveTab] = useState('dados');
  const [form, setForm] = useState({
    name: team?.name ?? '',
    country: team?.country ?? '',
    founded_year: team?.founded_year ?? '',
    image: null,
  });
  const [preview, setPreview] = useState(team?.image_path ? imgSrc(team.image_path) : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm(f => ({ ...f, image: file }));
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('O nome do time é obrigatório.'); return; }
    setSaving(true);
    setError('');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('country', form.country.trim());
    fd.append('founded_year', form.founded_year);
    if (form.image) fd.append('image', form.image);
    try {
      await onSave(fd, team?.id);
      onClose();
    } catch {
      setError('Erro ao salvar. Tente novamente.');
      setSaving(false);
    }
  };

  const tabStyle = (tab) => ({
    padding: '8px 18px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
    borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
    color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
    background: 'transparent',
  });

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="team-modal-title" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h2 className="modal-title" id="team-modal-title">{team ? 'Editar Time' : 'Novo Time'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fechar"><Ic.X /></button>
        </div>

        {team && (
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 20px' }}>
            <button style={tabStyle('dados')} onClick={() => setActiveTab('dados')}>Dados</button>
            <button style={tabStyle('ligas')} onClick={() => setActiveTab('ligas')}>Ligas & Histórico</button>
          </div>
        )}

        {activeTab === 'dados' && (
          <form className="modal-body" onSubmit={handleSubmit} style={{ overflowY: 'auto' }}>
            <div className="img-upload img-upload--square">
              <input type="file" accept="image/*" onChange={handleFile} aria-label="Escudo do time" />
              {preview ? (
                <>
                  <img src={preview} className="img-preview" alt="Pré-visualização" style={{ objectFit: 'contain' }} />
                  <div className="img-preview-overlay"><Ic.Camera /> Trocar escudo</div>
                </>
              ) : (
                <div className="img-upload-placeholder">
                  <span className="up-icon"><Ic.Camera /></span>
                  <span className="up-label">Escudo do time</span>
                  <span className="up-hint">PNG, JPG, WebP — máx. 5 MB</span>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="tm-name">Nome do Time *</label>
              <input id="tm-name" className="form-input" value={form.name} onChange={set('name')} placeholder="Ex: Flamengo" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="tm-country">País</label>
                <input id="tm-country" className="form-input" value={form.country} onChange={set('country')} placeholder="Ex: Brasil" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tm-year">Fundação</label>
                <input id="tm-year" className="form-input" type="number" value={form.founded_year} onChange={set('founded_year')} placeholder="Ex: 1895" min="1800" max={new Date().getFullYear()} />
              </div>
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving} onClick={addRipple}>
                <Ic.Plus />{saving ? 'Salvando…' : team ? 'Salvar alterações' : 'Adicionar time'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'ligas' && team && (
          <div className="modal-body" style={{ overflowY: 'auto' }}>
            <TeamLeagueHistoryTab team={team} leagues={leagues} onChanged={onHistoryChange} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Player Components ─────────────────────────────────────────────────────────

function PlayerCard({ player, index, exiting, onEdit, onDelete, onProfile }) {
  const history = player.history || [];
  const isChampion = history.some(h => h.champion);
  const leagueCount = history.length;
  const positions = player.positions_array || (player.positions ? player.positions.split(',').map(s => s.trim()).filter(Boolean) : []);
  const hasOvr = player.overall != null;
  const hasPot = player.potential != null;
  const color = ovrColor(player.overall);

  return (
    <article
      className={`card player-card${exiting ? ' exiting' : ''}`}
      style={{ '--delay': `${index * 55}ms`, cursor: 'pointer' }}
      onClick={() => onProfile(player)}
    >
      <div className="player-card-photo-wrapper">
        <PlayerPhoto src={player.image_path} alt={player.name} />
        <div className="player-photo-gradient" />
        <div className="card-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar jogador" onClick={() => onEdit(player)}>
            <Ic.Edit />
          </button>
          <button className="card-action-btn del" title="Excluir jogador" onClick={() => onDelete(player)}>
            <Ic.Trash />
          </button>
        </div>
        {isChampion && (
          <div style={{ position: 'absolute', top: 8, left: 8, fontSize: 18, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.6))' }} title="Campeão">🏆</div>
        )}
        {(player.award_count || 0) > 0 && (
          <div style={{ position: 'absolute', top: 8, right: isChampion ? 36 : 8, background: 'linear-gradient(135deg,#b45309,#f59e0b)', color: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.5))' }} title={`${player.award_count}× premiado`}>🏅</div>
        )}
        {(player.award_count || 0) === 0 && (player.highlight_count || 0) > 0 && (
          <div style={{ position: 'absolute', top: 8, right: isChampion ? 36 : 8, background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.5))' }} title={`${player.highlight_count}× destaque semanal`}>⭐</div>
        )}
        {hasOvr && (
          <div style={{ position: 'absolute', top: 8, left: isChampion ? 36 : 8, display: 'flex', flexDirection: 'column', alignItems: 'center', background: `${color}cc`, border: `1.5px solid ${color}`, borderRadius: 7, padding: '2px 6px', minWidth: 34, backdropFilter: 'blur(6px)' }}>
            <span style={{ fontSize: 8, fontWeight: 700, color: '#fff', letterSpacing: '0.06em' }}>OVR</span>
            <span style={{ fontSize: 17, fontWeight: 900, color: '#fff', lineHeight: 1.1 }}>{player.overall}</span>
            {hasPot && (
              <span style={{ fontSize: 9, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 1 }}>
                <PotArrow overall={player.overall} potential={player.potential} /> {player.potential}
              </span>
            )}
          </div>
        )}
        <div className="player-photo-name">{player.name}</div>
        {positions.length > 0 && (
          <div style={{ position: 'absolute', bottom: 38, left: 0, right: 0, display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap', padding: '0 8px' }}>
            {positions.slice(0, 2).map(pos => (
              <span key={pos} style={{ fontSize: 10, fontWeight: 600, background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 10, padding: '1px 7px', color: '#fff' }}>{pos}</span>
            ))}
            {positions.length > 2 && (
              <span style={{ fontSize: 10, fontWeight: 600, background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 10, padding: '1px 6px', color: '#fff' }}>+{positions.length - 2}</span>
            )}
          </div>
        )}
        <div className="player-stats-row">
          <span className="player-stat-badge">⚽ {player.goals}</span>
          <span className="player-stat-badge">🅰️ {player.assists}</span>
          {leagueCount > 0 && (
            <span className="player-stat-badge">{leagueCount} {leagueCount === 1 ? 'liga' : 'ligas'}</span>
          )}
        </div>
      </div>
      <div className="player-card-body">
        <TeamBadge name={player.team_name} image={player.team_image} />
      </div>
    </article>
  );
}

function PlayerRow({ player, index, exiting, onEdit, onDelete, onProfile }) {
  const history = player.history || [];
  const isChampion = history.some(h => h.champion);
  const positions = player.positions_array || (player.positions ? player.positions.split(',').map(s => s.trim()).filter(Boolean) : []);
  const ovrClr = ovrColor(player.overall);
  return (
    <tr style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease', cursor: 'pointer' }}
        onClick={() => onProfile(player)}>
      <td className="list-thumb-cell">
        <PlayerListThumb src={player.image_path} alt={player.name} />
      </td>
      <td>
        <span className="list-name">{player.name}</span>
        {isChampion && <span style={{ marginLeft: 6 }} title="Campeão">🏆</span>}
        {(player.award_count || 0) > 0 && <span style={{ marginLeft: 5, fontSize: 12 }} title={`${player.award_count} prêmio(s) individual(is)`}>🏅</span>}
      </td>
      <td>
        {positions.length > 0 ? (
          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            {positions.slice(0, 2).map(pos => (
              <span key={pos} style={{ fontSize: 10, fontWeight: 600, background: 'rgba(0,200,83,0.12)', border: '1px solid rgba(0,200,83,0.3)', borderRadius: 10, padding: '1px 6px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{pos}</span>
            ))}
            {positions.length > 2 && <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>+{positions.length - 2}</span>}
          </div>
        ) : <span className="list-muted">—</span>}
      </td>
      <td>
        {player.overall != null
          ? <span style={{ fontWeight: 800, color: ovrClr, fontSize: 14 }}>{player.overall}</span>
          : <span className="list-muted">—</span>}
      </td>
      <td>
        {player.potential != null
          ? <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 2 }}>
              <PotArrow overall={player.overall} potential={player.potential} />{player.potential}
            </span>
          : <span className="list-muted">—</span>}
      </td>
      <td><span className="list-muted">{player.nationality || '—'}</span></td>
      <td><span className="list-muted">{player.age != null ? `${player.age}` : '—'}</span></td>
      <td><span className="list-muted">{player.goals}</span></td>
      <td><span className="list-muted">{player.assists}</span></td>
      <td><span className="list-muted">{history.length || '—'}</span></td>
      <td><TeamBadge name={player.team_name} image={player.team_image} /></td>
      <td>
        <div className="list-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar" onClick={() => onEdit(player)}>
            <Ic.Edit />
          </button>
          <button className="card-action-btn del" title="Excluir" onClick={() => onDelete(player)}>
            <Ic.Trash />
          </button>
        </div>
      </td>
    </tr>
  );
}

function PlayerHistoryForm({ playerId, leagues, teams, usedIds, entry, onSave, onCancel }) {
  const available = entry
    ? leagues
    : leagues.filter(l => !usedIds.includes(l.id));

  const [form, setForm] = useState({
    league_id: entry?.league_id ?? null,
    team_id: entry?.team_id ?? null,
    season: entry?.season ?? '',
    goals: entry?.goals ?? 0,
    assists: entry?.assists ?? 0,
    placement: entry?.placement ?? '',
    champion: entry?.champion ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!entry && !form.league_id) { setError('Selecione uma liga.'); return; }
    setSaving(true);
    setError('');
    try {
      const body = {
        team_id: form.team_id,
        season: form.season.trim() || null,
        goals: parseInt(form.goals) || 0,
        assists: parseInt(form.assists) || 0,
        placement: form.placement !== '' ? parseInt(form.placement) : null,
        champion: form.champion,
      };
      let res;
      if (entry) {
        res = await fetch(`/api/players/${playerId}/history/${entry.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
      } else {
        body.league_id = form.league_id;
        res = await fetch(`/api/players/${playerId}/history`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
      }
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erro ao salvar.'); setSaving(false); return; }
      // data = { history_entry, player_totals }
      await onSave(data.player_totals, !!entry);
    } catch {
      setError('Erro ao salvar. Tente novamente.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ background: 'var(--bg-surface-2)', borderRadius: 10, padding: 14, marginTop: 10 }}>
      <div className="form-group" style={{ marginBottom: 10 }}>
        <label className="form-label">Liga</label>
        {entry ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-surface-3)', borderRadius: 8, fontSize: 13 }}>
            {entry.league_image
              ? <img src={imgSrc(entry.league_image)} alt="" width={16} height={16} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
              : null}
            <span>{entry.league_name}</span>
          </div>
        ) : (
          <LeagueSelectDropdown leagues={available} value={form.league_id} onChange={id => setForm(f => ({ ...f, league_id: id }))} />
        )}
      </div>
      <div className="form-group" style={{ marginBottom: 10 }}>
        <label className="form-label">Time (nesta liga)</label>
        <TeamSelectDropdown teams={teams} value={form.team_id} onChange={id => setForm(f => ({ ...f, team_id: id }))} placeholder="Sem time registrado" />
      </div>
      <div className="form-row" style={{ marginBottom: 10 }}>
        <div className="form-group">
          <label className="form-label" htmlFor="ph-season">Temporada</label>
          <input id="ph-season" className="form-input" value={form.season} onChange={set('season')} placeholder="Ex: 2023/24" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="ph-placement">Colocação</label>
          <input id="ph-placement" className="form-input" type="number" min="1" value={form.placement} onChange={set('placement')} placeholder="Ex: 1" />
        </div>
      </div>
      <div className="form-row" style={{ marginBottom: 10 }}>
        <div className="form-group">
          <label className="form-label" htmlFor="ph-goals">Gols</label>
          <input id="ph-goals" className="form-input" type="number" min="0" value={form.goals} onChange={set('goals')} placeholder="0" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="ph-assists">Assistências</label>
          <input id="ph-assists" className="form-input" type="number" min="0" value={form.assists} onChange={set('assists')} placeholder="0" />
        </div>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 10, cursor: 'pointer' }}>
        <input type="checkbox" checked={form.champion} onChange={e => setForm(f => ({ ...f, champion: e.target.checked }))} />
        🏆 Foi campeão nesta liga
      </label>
      {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 8 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn-primary" disabled={saving} style={{ fontSize: 12, padding: '6px 14px' }}>
          {saving ? 'Salvando…' : entry ? 'Atualizar' : 'Adicionar'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel} style={{ fontSize: 12, padding: '6px 14px' }}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function PlayerHistoryTab({ player, leagues, teams, onChanged }) {
  const [history, setHistory] = useState(player?.history || []);
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState(null);
  const [playerTotals, setPlayerTotals] = useState({ goals: player.goals ?? 0, assists: player.assists ?? 0 });
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  };

  const refreshHistory = async () => {
    const res = await fetch(`/api/players/${player.id}/history`);
    const data = await res.json();
    setHistory(Array.isArray(data) ? data : []);
  };

  const applyTotals = (newTotals, prevTotals, isEdit) => {
    if (!newTotals) return;
    const goalDiff = newTotals.goals - prevTotals.goals;
    const assistDiff = newTotals.assists - prevTotals.assists;
    setPlayerTotals({ goals: newTotals.goals, assists: newTotals.assists });
    onChanged(newTotals);
    const action = isEdit ? 'atualizada' : 'salva';
    let msg = `✅ Liga ${action}!`;
    if (goalDiff !== 0 || assistDiff !== 0) {
      const parts = [];
      if (goalDiff !== 0) parts.push(`${goalDiff > 0 ? '+' : ''}${goalDiff} gols`);
      if (assistDiff !== 0) parts.push(`${assistDiff > 0 ? '+' : ''}${assistDiff} assist.`);
      msg += ` ${parts.join(', ')} → Total: ${newTotals.goals} ⚽ ${newTotals.assists} 🅰️`;
    } else {
      msg += ` Total: ${newTotals.goals} ⚽ ${newTotals.assists} 🅰️`;
    }
    showToast(msg);
  };

  const handleDelete = async (historyId) => {
    const prev = { ...playerTotals };
    const res = await fetch(`/api/players/${player.id}/history/${historyId}`, { method: 'DELETE' });
    const data = await res.json();
    await refreshHistory();
    if (data.player_totals) {
      setPlayerTotals({ goals: data.player_totals.goals, assists: data.player_totals.assists });
      onChanged(data.player_totals);
      const goalDiff = data.player_totals.goals - prev.goals;
      const assistDiff = data.player_totals.assists - prev.assists;
      let msg = `🗑️ Liga removida!`;
      if (goalDiff !== 0 || assistDiff !== 0) {
        const parts = [];
        if (goalDiff !== 0) parts.push(`${goalDiff > 0 ? '+' : ''}${goalDiff} gols`);
        if (assistDiff !== 0) parts.push(`${assistDiff > 0 ? '+' : ''}${assistDiff} assist.`);
        msg += ` ${parts.join(', ')} → Total: ${data.player_totals.goals} ⚽ ${data.player_totals.assists} 🅰️`;
      }
      showToast(msg);
    }
  };

  const usedIds = history.map(h => h.league_id);

  return (
    <div>
      {history.length === 0 && !showForm && (
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>Nenhuma liga no histórico ainda.</p>
      )}
      {history.map(h => (
        <div key={h.id} style={{
          display: 'flex', flexDirection: 'column', gap: 4,
          background: 'var(--bg-surface-2)', borderRadius: 10, padding: '10px 12px', marginBottom: 8,
        }}>
          {editEntry?.id === h.id ? (
            <PlayerHistoryForm
              playerId={player.id}
              leagues={leagues}
              teams={teams}
              usedIds={usedIds}
              entry={h}
              onSave={async (newTotals, isEdit) => { const prev = { ...playerTotals }; setEditEntry(null); await refreshHistory(); applyTotals(newTotals, prev, isEdit); }}
              onCancel={() => setEditEntry(null)}
            />
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {h.league_image
                    ? <img src={imgSrc(h.league_image)} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
                    : <span style={{ width: 20, height: 20, background: 'var(--bg-surface-3)', borderRadius: 3, display: 'inline-block' }} />}
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{h.league_name}</span>
                  {h.season && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{h.season}</span>}
                  {h.champion && <span style={{ fontSize: 11, background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 7px', fontWeight: 700 }}>🏆 Campeão</span>}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="card-action-btn edit" title="Editar" onClick={() => { setShowForm(false); setEditEntry(h); }}>
                    <Ic.Edit />
                  </button>
                  <button className="card-action-btn del" title="Remover" onClick={() => handleDelete(h.id)}>
                    <Ic.Trash />
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-secondary)', paddingLeft: 28, flexWrap: 'wrap' }}>
                <span>⚽ {h.goals} gols</span>
                <span>🅰️ {h.assists} assist.</span>
                {h.placement && <span>{placementLabel(h.placement)}</span>}
                {h.team_name && <span>🛡️ {h.team_name}</span>}
              </div>
            </>
          )}
        </div>
      ))}

      {showForm && !editEntry && (
        <PlayerHistoryForm
          playerId={player.id}
          leagues={leagues}
          teams={teams}
          usedIds={usedIds}
          entry={null}
          onSave={async (newTotals, isEdit) => { const prev = { ...playerTotals }; setShowForm(false); await refreshHistory(); applyTotals(newTotals, prev, isEdit); }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {!showForm && !editEntry && (
        <button className="btn-secondary" style={{ fontSize: 12, marginTop: 4 }} onClick={() => setShowForm(true)}>
          <Ic.Plus /> Adicionar Liga
        </button>
      )}
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function calcAge(birthDate) {
  if (!birthDate) return null;
  const today = new Date();
  const dob = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

function OvrSlider({ label, value, onChange }) {
  const color = ovrColor(value);
  return (
    <div className="form-group">
      <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{label}</span>
        <span style={{ fontWeight: 900, color, fontSize: 20, minWidth: 36, textAlign: 'right' }}>{value ?? '—'}</span>
      </label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input
          type="range" min="0" max="99" value={value ?? 70}
          onChange={e => onChange(parseInt(e.target.value))}
          style={{ flex: 1, accentColor: color, height: 6 }}
        />
        <input
          type="number" min="0" max="99" value={value ?? ''}
          onChange={e => { const v = parseInt(e.target.value); onChange(isNaN(v) ? null : Math.min(99, Math.max(0, v))); }}
          style={{ width: 52, background: 'var(--bg-surface)', border: `1.5px solid ${color}`, borderRadius: 7, color: color, fontWeight: 800, textAlign: 'center', padding: '4px 0', fontSize: 14 }}
          placeholder="0"
        />
      </div>
    </div>
  );
}

function PlayerModal({ player, teams, leagues, onClose, onSave, onHistoryChange }) {
  const [activeTab, setActiveTab] = useState('dados');

  const initPositions = () => {
    if (!player?.positions) return [];
    return player.positions.split(',').map(s => s.trim()).filter(Boolean);
  };
  const initSkills = () => {
    if (!player?.skills) return [];
    return player.skills.split(',').map(s => s.trim()).filter(Boolean);
  };

  const [form, setForm] = useState({
    name: player?.name ?? '',
    team_id: player?.team_id ?? null,
    image: null,
    nationality: player?.nationality ?? '',
    birth_date: player?.birth_date ? player.birth_date.split('T')[0] : '',
    overall: player?.overall ?? null,
    potential: player?.potential ?? null,
  });
  const [positions, setPositions] = useState(initPositions);
  const [skills, setSkills] = useState(initSkills);
  const [displayTotals, setDisplayTotals] = useState({ goals: player?.goals ?? 0, assists: player?.assists ?? 0 });
  const displayGoals = useCountUp(displayTotals.goals);
  const displayAssists = useCountUp(displayTotals.assists);
  const [preview, setPreview] = useState(player?.image_path ? imgSrc(player.image_path) : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm(f => ({ ...f, image: file }));
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('O nome do jogador é obrigatório.'); return; }
    setSaving(true);
    setError('');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('team_id', form.team_id ?? '');
    fd.append('nationality', form.nationality ?? '');
    fd.append('birth_date', form.birth_date ?? '');
    fd.append('overall', form.overall != null ? String(form.overall) : '');
    fd.append('potential', form.potential != null ? String(form.potential) : '');
    fd.append('positions', positions.join(', '));
    fd.append('skills', skills.join(', '));
    if (form.image) fd.append('image', form.image);
    try {
      await onSave(fd, player?.id);
      onClose();
    } catch {
      setError('Erro ao salvar. Tente novamente.');
      setSaving(false);
    }
  };

  const tabStyle = (tab) => ({
    padding: '8px 18px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
    borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
    color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
    background: 'transparent',
  });

  const sectionLabel = (text) => (
    <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)', marginBottom: 10, marginTop: 18, paddingBottom: 5, borderBottom: '1px solid var(--border)' }}>{text}</div>
  );

  const liveAge = calcAge(form.birth_date);

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="player-modal-title" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h2 className="modal-title" id="player-modal-title">{player ? 'Editar Jogador' : 'Novo Jogador'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fechar"><Ic.X /></button>
        </div>

        {player && (
          <>
            <div style={{ display: 'flex', gap: 20, padding: '8px 20px', background: 'var(--bg-surface-2)', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <span>⚽ <strong>{displayGoals}</strong> gols</span>
              <span>🅰️ <strong>{displayAssists}</strong> assist.</span>
            </div>
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 20px' }}>
              <button style={tabStyle('dados')} onClick={() => setActiveTab('dados')}>Dados</button>
              <button style={tabStyle('historico')} onClick={() => setActiveTab('historico')}>Histórico de Ligas</button>
            </div>
          </>
        )}

        {activeTab === 'dados' && (
          <form className="modal-body" onSubmit={handleSubmit} style={{ overflowY: 'auto' }}>
            {sectionLabel('Identificação')}
            <div className="img-upload img-upload--player">
              <input type="file" accept="image/*" onChange={handleFile} aria-label="Foto do jogador" />
              {preview ? (
                <>
                  <img src={preview} className="img-preview" alt="Pré-visualização" />
                  <div className="img-preview-overlay"><Ic.Camera /> Trocar foto</div>
                </>
              ) : (
                <div className="img-upload-placeholder">
                  <span className="up-icon"><Ic.Camera /></span>
                  <span className="up-label">Foto do jogador</span>
                  <span className="up-hint">PNG, JPG, WebP — máx. 5 MB</span>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pl-name">Nome do Jogador *</label>
              <input id="pl-name" className="form-input" value={form.name} onChange={set('name')} placeholder="Ex: Ronaldo" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="pl-nationality">Nacionalidade</label>
                <input id="pl-nationality" className="form-input" value={form.nationality} onChange={set('nationality')} placeholder="Ex: Brasileiro" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="pl-birth-date" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Data de Nascimento</span>
                  {liveAge != null && <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>({liveAge} anos)</span>}
                </label>
                <input id="pl-birth-date" className="form-input" type="date" value={form.birth_date} onChange={set('birth_date')} />
              </div>
            </div>

            {sectionLabel('Posições e Habilidades')}
            <div className="form-group">
              <label className="form-label">Posições</label>
              <ChipInput value={positions} onChange={setPositions} suggestions={POSITION_SUGGESTIONS} placeholder="Digite e pressione Enter ou vírgula…" />
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4, display: 'block' }}>Pressione Enter ou vírgula para adicionar</span>
            </div>
            <div className="form-group">
              <label className="form-label">Habilidades</label>
              <ChipInput value={skills} onChange={setSkills} suggestions={SKILL_SUGGESTIONS} placeholder="Digite e pressione Enter ou vírgula…" />
            </div>

            {sectionLabel('Atributos')}
            <OvrSlider label="Overall" value={form.overall} onChange={v => setForm(f => ({ ...f, overall: v }))} />
            <OvrSlider label="Potencial" value={form.potential} onChange={v => setForm(f => ({ ...f, potential: v }))} />
            {form.overall != null && form.potential != null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginBottom: 10, color: 'var(--text-secondary)' }}>
                <PotArrow overall={form.overall} potential={form.potential} />
                {form.potential > form.overall ? 'Alto potencial de crescimento' : form.potential < form.overall ? 'Em declínio' : 'No pico'}
              </div>
            )}

            {sectionLabel('Time')}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-surface-2)', borderRadius: 8, padding: '9px 12px', marginBottom: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span style={{ fontSize: 16 }}>⚽</span>
              Gols e assistências são calculados automaticamente a partir do histórico de ligas.
            </div>
            <div className="form-group">
              <label className="form-label">Time Atual</label>
              <TeamSelectDropdown
                teams={teams}
                value={form.team_id}
                onChange={id => setForm(f => ({ ...f, team_id: id }))}
              />
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving} onClick={addRipple}>
                <Ic.Plus />{saving ? 'Salvando…' : player ? 'Salvar alterações' : 'Adicionar jogador'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'historico' && player && (
          <div className="modal-body" style={{ overflowY: 'auto' }}>
            <PlayerHistoryTab
              player={player}
              leagues={leagues}
              teams={teams}
              onChanged={(newTotals) => {
                if (newTotals) setDisplayTotals({ goals: newTotals.goals, assists: newTotals.assists });
                onHistoryChange();
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function HighlightCard({ medal, label, player, stat, ovr }) {
  const color = ovrColor(ovr);
  return (
    <div className="highlight-card" style={{ position: 'relative' }}>
      <div className="highlight-medal">{medal}</div>
      <HighlightPhoto src={player.image_path} alt={player.name} />
      {ovr != null && (
        <div style={{
          position: 'absolute', top: 8, right: 8,
          background: `${color}cc`, border: `1.5px solid ${color}`,
          borderRadius: 6, padding: '2px 6px', backdropFilter: 'blur(4px)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}>
          <span style={{ fontSize: 7, fontWeight: 700, color: '#fff', letterSpacing: '0.06em' }}>OVR</span>
          <span style={{ fontSize: 13, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{ovr}</span>
        </div>
      )}
      <div className="highlight-info">
        <div className="highlight-label">{label}</div>
        <div className="highlight-name">{player.name}</div>
        <div className="highlight-stat">{stat}</div>
        <div style={{ marginTop: 5 }}>
          <TeamBadge name={player.team_name} image={player.team_image} />
        </div>
      </div>
    </div>
  );
}

function PlayersHighlights({ players }) {
  if (!players.length) return null;

  const topScorer = [...players].sort((a, b) => b.goals - a.goals)[0];
  const topAssist = [...players].sort((a, b) => b.assists - a.assists)[0];
  const topComplete = [...players].sort((a, b) => (b.goals + b.assists) - (a.goals + a.assists))[0];

  const withTitles = players
    .map(p => ({ ...p, titleCount: (p.history || []).filter(h => h.champion).length }))
    .filter(p => p.titleCount > 0);
  const topChampion = withTitles.length ? withTitles.sort((a, b) => b.titleCount - a.titleCount)[0] : null;

  const playersWithOvr = players.filter(p => p.overall != null);
  const topOvr = playersWithOvr.length ? [...playersWithOvr].sort((a, b) => b.overall - a.overall)[0] : null;
  const playersWithPot = players.filter(p => p.potential != null);
  const topPot = playersWithPot.length ? [...playersWithPot].sort((a, b) => b.potential - a.potential)[0] : null;

  const topScorerGoals = topScorer.goals;
  const topAssistCount = topAssist.assists;
  const topCompleteCount = topComplete.goals + topComplete.assists;

  return (
    <div className="players-highlights">
      <HighlightCard
        medal="🥇"
        label="Artilheiro"
        player={topScorer}
        stat={`${topScorerGoals} gol${topScorerGoals !== 1 ? 's' : ''}`}
        ovr={topScorer.overall}
      />
      <HighlightCard
        medal="🎯"
        label="Garçom"
        player={topAssist}
        stat={`${topAssistCount} assistência${topAssistCount !== 1 ? 's' : ''}`}
        ovr={topAssist.overall}
      />
      <HighlightCard
        medal="⭐"
        label="Mais Completo"
        player={topComplete}
        stat={`${topCompleteCount} contribuições`}
        ovr={topComplete.overall}
      />
      {topChampion && (
        <HighlightCard
          medal="🏆"
          label="Mais Campeão"
          player={topChampion}
          stat={`${topChampion.titleCount} título${topChampion.titleCount !== 1 ? 's' : ''}`}
          ovr={topChampion.overall}
        />
      )}
      {topOvr && (
        <HighlightCard
          medal="⭐"
          label="Maior Overall"
          player={topOvr}
          stat={`OVR ${topOvr.overall}`}
          ovr={topOvr.overall}
        />
      )}
      {topPot && (
        <HighlightCard
          medal="🚀"
          label="Maior Potencial"
          player={topPot}
          stat={`POT ${topPot.potential}`}
          ovr={topPot.overall}
        />
      )}
    </div>
  );
}

// ── Player Profile ────────────────────────────────────────────────────────────

function BigPlayerPhoto({ src, alt }) {
  const { resolved, handleError } = useSafeImg(src, FB_PERSON);
  if (!src) return <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>👤</div>;
  return <img src={resolved} alt={alt} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border)' }} onError={handleError} />;
}

function PlayerProfile({ player, onBack }) {
  const history = player.history || [];
  const totalGoals = player.goals;
  const totalAssists = player.assists;
  const totalTitles = history.filter(h => h.champion).length;
  const leagueCount = history.length;
  const [weeklyHighlights, setWeeklyHighlights] = useState(null);
  const [playerAwards, setPlayerAwards] = useState(null);

  useEffect(() => {
    fetch(`/api/players/${player.id}/weekly-highlights`)
      .then(r => r.json())
      .then(d => setWeeklyHighlights(Array.isArray(d) ? d : []))
      .catch(() => setWeeklyHighlights([]));
    fetch(`/api/players/${player.id}/awards`)
      .then(r => r.json())
      .then(d => setPlayerAwards(Array.isArray(d) ? d : []))
      .catch(() => setPlayerAwards([]));
  }, [player.id]);

  const placementIcon = (p) => {
    if (!p) return null;
    if (p === 1) return '🥇';
    if (p === 2) return '🥈';
    if (p === 3) return '🥉';
    return `${p}º`;
  };

  const positions = player.positions_array || (player.positions ? player.positions.split(',').map(s => s.trim()).filter(Boolean) : []);
  const skills = player.skills_array || (player.skills ? player.skills.split(',').map(s => s.trim()).filter(Boolean) : []);
  const age = player.age ?? calcAge(player.birth_date);
  const ovrClr = ovrColor(player.overall);
  const potClr = ovrColor(player.potential);

  const stats = [
    { label: 'Gols', value: totalGoals, icon: '⚽' },
    { label: 'Assist.', value: totalAssists, icon: '🅰️' },
    { label: 'Títulos', value: totalTitles, icon: '🏆' },
    { label: 'Ligas', value: leagueCount, icon: '🏟️' },
  ];
  if (weeklyHighlights?.length) stats.push({ label: 'Destaques', value: weeklyHighlights.length, icon: '🌟' });
  if (playerAwards?.length) stats.push({ label: 'Prêmios', value: playerAwards.length, icon: '🏅' });

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 0 40px' }}>
      <button className="btn-secondary" style={{ marginBottom: 24, fontSize: 13 }} onClick={onBack}>
        ← Voltar
      </button>

      {/* ── Header do perfil ── */}
      <div style={{ background: 'var(--bg-surface)', borderRadius: 16, padding: 24, marginBottom: 20, border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24, flexWrap: 'wrap' }}>
          <BigPlayerPhoto src={player.image_path} alt={player.name} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>{player.name}</h1>

            {/* meta: nationality, age, birth_date */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>
              {player.nationality && <span>{player.nationality}</span>}
              {age != null && <span>• {age} anos</span>}
              {player.birth_date && (
                <span>• {new Date(player.birth_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</span>
              )}
            </div>

            {/* position chips */}
            {positions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
                {positions.map(pos => (
                  <span key={pos} style={{ fontSize: 11, fontWeight: 600, background: 'rgba(0,200,83,0.14)', border: '1px solid rgba(0,200,83,0.35)', borderRadius: 20, padding: '2px 9px', color: 'var(--text)' }}>{pos}</span>
                ))}
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <TeamBadge name={player.team_name} image={player.team_image} />
            </div>

            {/* OVR / POT / stats row */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              {player.overall != null && (
                <div style={{ background: `${ovrClr}18`, border: `1.5px solid ${ovrClr}60`, borderRadius: 10, padding: '6px 14px', textAlign: 'center', minWidth: 54 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: ovrClr, letterSpacing: '0.1em' }}>OVR</div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: ovrClr, lineHeight: 1.1 }}>{player.overall}</div>
                </div>
              )}
              {player.potential != null && (
                <div style={{ background: `${potClr}18`, border: `1.5px solid ${potClr}60`, borderRadius: 10, padding: '6px 14px', textAlign: 'center', minWidth: 54 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: potClr, letterSpacing: '0.1em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                    POT <PotArrow overall={player.overall} potential={player.potential} />
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: potClr, lineHeight: 1.1 }}>{player.potential}</div>
                </div>
              )}
              {stats.map(s => (
                <div key={s.label} style={{ textAlign: 'center', background: 'var(--bg-surface-2)', borderRadius: 10, padding: '8px 12px', minWidth: 50 }}>
                  <div style={{ fontSize: 16 }}>{s.icon}</div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {history.some(h => h.goals > 0 || h.assists > 0) && (
          <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Detalhamento por liga</div>
            {history.filter(h => h.goals > 0 || h.assists > 0).map(h => (
              <div key={h.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text)' }}>{h.league_name}{h.season ? ` · ${h.season}` : ''}</span>
                <span style={{ color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>{h.goals} ⚽ &nbsp;{h.assists} 🅰️</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Seção de Atributos ── */}
      {(player.overall != null || player.potential != null || skills.length > 0) && (
        <div style={{ background: 'var(--bg-surface)', borderRadius: 16, padding: 20, marginBottom: 20, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: 14 }}>Atributos</div>
          {player.overall != null && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                <span style={{ color: ovrClr }}>OVR</span>
                <span style={{ color: ovrClr }}>{player.overall}/99</span>
              </div>
              <div style={{ height: 8, background: 'var(--bg-surface-2)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(player.overall / 99) * 100}%`, background: ovrClr, borderRadius: 4, transition: 'width 0.6s ease' }} />
              </div>
            </div>
          )}
          {player.potential != null && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                <span style={{ color: potClr, display: 'flex', alignItems: 'center', gap: 4 }}>
                  POT <PotArrow overall={player.overall} potential={player.potential} />
                </span>
                <span style={{ color: potClr }}>{player.potential}/99</span>
              </div>
              <div style={{ height: 8, background: 'var(--bg-surface-2)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(player.potential / 99) * 100}%`, background: potClr, borderRadius: 4, transition: 'width 0.6s ease' }} />
              </div>
            </div>
          )}
          {skills.length > 0 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)', marginBottom: 8 }}>Habilidades</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {skills.map(sk => (
                  <span key={sk} style={{ fontSize: 12, fontWeight: 600, background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(6px)', border: '1px solid var(--border)', borderRadius: 20, padding: '3px 10px', color: 'var(--text)' }}>⚡ {sk}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {history.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Histórico de Ligas</h2>
          <div style={{ position: 'relative', paddingLeft: 24 }}>
            <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 2, background: 'var(--border)' }} />
            {history.map((h) => (
              <div key={h.id} style={{ position: 'relative', marginBottom: 16 }}>
                <div style={{ position: 'absolute', left: -20, top: 14, width: 10, height: 10, borderRadius: '50%', background: h.champion ? '#ffd700' : 'var(--accent)', border: '2px solid var(--bg-surface)' }} />
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                    {h.league_image && <img src={imgSrc(h.league_image)} alt="" width={24} height={24} style={{ borderRadius: 4, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{h.league_name}</span>
                    {h.season && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{h.season}</span>}
                    {h.champion && <span style={{ fontSize: 11, background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 8px', fontWeight: 700 }}>🏆 Campeão</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    <span>⚽ {h.goals} gols</span>
                    <span>🅰️ {h.assists} assistências</span>
                    {h.placement && <span>{placementIcon(h.placement)} {h.placement === 1 ? '1º lugar' : h.placement === 2 ? '2º lugar' : h.placement === 3 ? '3º lugar' : `${h.placement}º lugar`}</span>}
                    {h.team_name && <span>🛡️ {h.team_name}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {weeklyHighlights && weeklyHighlights.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>🌟 Melhores da Semana</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {weeklyHighlights.map((wh, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px' }}>
                {wh.league_image
                  ? <img src={imgSrc(wh.league_image)} alt="" width={28} height={28} style={{ borderRadius: 4, objectFit: 'contain', flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
                  : <div style={{ width: 28, height: 28, background: 'var(--bg-surface-2)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>⚽</div>}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{wh.league_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{wh.week_label}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <span style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', borderRadius: 14, padding: '2px 9px', fontSize: 11, fontWeight: 700 }}>
                    {wh.position_in_list}º lugar
                  </span>
                  {wh.note && <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontStyle: 'italic', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>"{wh.note}"</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {playerAwards && playerAwards.length > 0 && (
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>🏅 Prêmios Individuais</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {playerAwards.map((a, i) => {
              const meta = CATEGORY_META[a.category] || { icon: '🏅', label: a.category, color: '#f59e0b', statSuffix: '' };
              const badge = POSITION_BADGE_STYLE[a.position - 1];
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-surface)', border: `1px solid ${meta.color}30`, borderRadius: 12, padding: '10px 14px' }}>
                  {a.league_image
                    ? <img src={imgSrc(a.league_image)} alt="" width={28} height={28} style={{ borderRadius: 4, objectFit: 'contain', flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
                    : <div style={{ width: 28, height: 28, background: 'var(--bg-surface-2)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>⚽</div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{a.league_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.season}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                    <span style={{ fontSize: 13 }}>{meta.icon}</span>
                    <span style={{ fontSize: 12, color: meta.color, fontWeight: 600 }}>{meta.label}</span>
                    <div style={{ ...badge, borderRadius: 10, padding: '2px 9px', fontSize: 11, fontWeight: 700 }}>{a.position}º</div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: meta.color }}>{a.stat_value} {meta.statSuffix}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {history.length === 0 && !weeklyHighlights?.length && (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: 40 }}>Nenhum histórico registrado.</p>
      )}
    </div>
  );
}

// ── Players Page ──────────────────────────────────────────────────────────────

function getPageNumbers(current, total) {
  if (total <= 1) return [1];
  const pages = new Set([1, total, current]);
  for (let i = current - 2; i <= current + 2; i++) {
    if (i > 0 && i <= total) pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push('...');
    result.push(sorted[i]);
  }
  return result;
}

function pageBtnStyle(isActive, isDisabled) {
  return {
    minWidth: 32, height: 32, padding: '0 8px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `1px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
    borderRadius: 6,
    background: isActive ? 'var(--accent)' : 'var(--bg-surface)',
    color: isActive ? '#fff' : 'var(--text)',
    opacity: isDisabled ? 0.35 : 1,
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    fontSize: 13, fontWeight: isActive ? 700 : 500,
    pointerEvents: isDisabled ? 'none' : 'auto',
    transition: 'background 0.15s',
  };
}

function loadPS(key, def) {
  try { return JSON.parse(sessionStorage.getItem('fc-players-state') || '{}')[key] ?? def; }
  catch { return def; }
}

function PlayersPage({ teamFilter, onTeamFilterChange }) {
  const LIMIT = 10;

  // Pagination
  const [page, setPage]             = useState(() => loadPS('page', 1));
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal]           = useState(0);

  // Data
  const [players, setPlayers]               = useState([]);
  const [teams, setTeams]                   = useState([]);
  const [leagues, setLeagues]               = useState([]);
  const [allPositions, setAllPositions]     = useState([]);
  const [allNationalities, setAllNat]       = useState([]);
  const [loading, setLoading]               = useState(true);

  // View / sort
  const [view, setView]   = useState(() => localStorage.getItem('fc-players-view') || 'grid');
  const [sortBy, setSortBy] = useState(() => loadPS('sortBy', 'recent'));

  // Filters — searchInput is the live value, search is debounced
  const [searchInput, setSearchInput]       = useState(() => loadPS('search', ''));
  const [search, setSearch]                 = useState(() => loadPS('search', ''));
  const [filterPosition, setFilterPosition] = useState(() => loadPS('filterPosition', ''));
  const [filterNationality, setFilterNat]   = useState(() => loadPS('filterNationality', ''));
  const [filterOvrMin, setFilterOvrMin]     = useState(() => loadPS('filterOvrMin', ''));
  const [filterOvrMax, setFilterOvrMax]     = useState(() => loadPS('filterOvrMax', ''));
  const [leagueFilter, setLeagueFilter]     = useState(() => loadPS('leagueFilter', null));
  const [leagueOptions, setLeagueOptions]   = useState([]);

  // Modals
  const [modal, setModal]               = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds]     = useState(new Set());
  const [profilePlayer, setProfilePlayer] = useState(null);
  const [importModal, setImportModal]   = useState(false);

  // Refs
  const searchTimerRef  = useRef(null);
  const abortRef        = useRef(null);
  const listTopRef      = useRef(null);
  const teamFilterRef   = useRef(teamFilter);

  useEffect(() => { localStorage.setItem('fc-players-view', view); }, [view]);

  // Persist state for back-navigation restoration
  useEffect(() => {
    try {
      sessionStorage.setItem('fc-players-state', JSON.stringify({
        page, search, filterPosition, filterNationality: filterNationality, filterOvrMin, filterOvrMax, sortBy, leagueFilter,
      }));
    } catch {}
  }, [page, search, filterPosition, filterNationality, filterOvrMin, filterOvrMax, sortBy, leagueFilter]);

  // Reset page when teamFilter changes from a parent (not on mount)
  useEffect(() => {
    if (teamFilterRef.current !== teamFilter) {
      teamFilterRef.current = teamFilter;
      setPage(1);
    }
  }, [teamFilter]);

  // Fetch positions + nationalities for filter dropdowns
  const fetchMeta = useCallback(() => {
    fetch('/api/players/meta')
      .then(r => r.json())
      .then(d => { setAllPositions(d.positions || []); setAllNat(d.nationalities || []); })
      .catch(() => {});
  }, []);

  useEffect(() => { fetchMeta(); }, [fetchMeta]);

  const fetchTeams = useCallback(async () => {
    try { const d = await fetch(API_TEAMS).then(r => r.json()); setTeams(Array.isArray(d) ? d : []); }
    catch { setTeams([]); }
  }, []);

  const fetchLeagues = useCallback(async () => {
    try { const d = await fetch(API_LEAGUES).then(r => r.json()); setLeagues(Array.isArray(d) ? d : []); }
    catch { setLeagues([]); }
  }, []);

  useEffect(() => { fetchTeams(); fetchLeagues(); }, [fetchTeams, fetchLeagues]);

  useEffect(() => {
    fetch('/api/players/meta/leagues')
      .then(r => r.json())
      .then(data => {
        if (!Array.isArray(data)) return;
        setLeagueOptions(data.map(l => ({
          value: l.id,
          label: l.name,
          count: parseInt(l.player_count),
          icon: l.image_path
            ? <img src={l.image_path.startsWith('http') ? l.image_path : `${UPLOADS}${l.image_path}`}
                style={{ width: 16, height: 16, borderRadius: '50%', objectFit: 'cover' }}
                onError={e => { e.target.style.display = 'none'; }}
              />
            : '🏆',
        })));
      })
      .catch(() => {});
  }, []);

  const teamOptions = useMemo(() => [
    { value: 0, label: 'Sem time' },
    ...teams.map(t => ({
      value: t.id,
      label: t.name,
      icon: t.image_path
        ? <img src={`${UPLOADS}${t.image_path}`} style={{ width: 16, height: 16, borderRadius: '50%', objectFit: 'cover' }} alt="" />
        : '🏟️',
    })),
  ], [teams]);

  const positionOptions = useMemo(() =>
    allPositions.map(p => ({ value: p, label: p })), [allPositions]);

  const nationalityOptions = useMemo(() =>
    allNationalities.map(n => ({ value: n, label: n })), [allNationalities]);

  const fetchPlayers = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT, sort: sortBy });
      if (search)              params.set('search', search);
      if (filterPosition)      params.set('position', filterPosition);
      if (filterNationality)   params.set('nationality', filterNationality);
      if (filterOvrMin !== '')  params.set('overall_min', filterOvrMin);
      if (filterOvrMax !== '')  params.set('overall_max', filterOvrMax);
      if (teamFilter === 0)         params.set('team_id', '0');
      else if (teamFilter != null)  params.set('team_id', teamFilter);
      if (leagueFilter != null)     params.set('league_id', leagueFilter);

      const json = await fetch(`${API_PLAYERS}?${params}`, { signal: abortRef.current.signal }).then(r => r.json());
      setPlayers(Array.isArray(json.data) ? json.data : []);
      setTotalPages(json.pagination?.totalPages ?? 0);
      setTotal(json.pagination?.total ?? 0);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setPlayers([]); setTotalPages(0); setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterPosition, filterNationality, filterOvrMin, filterOvrMax, sortBy, teamFilter, leagueFilter]);

  useEffect(() => { fetchPlayers(); }, [fetchPlayers]);

  // Search debounce — update UI immediately, fire API after 400 ms
  const handleSearchChange = (value) => {
    setSearchInput(value);
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => { setSearch(value); setPage(1); }, 400);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSave = async (formData, id) => {
    const res = await fetch(id ? `${API_PLAYERS}/${id}` : API_PLAYERS, { method: id ? 'PUT' : 'POST', body: formData });
    if (!res.ok) throw new Error('Save failed');
    await fetchPlayers();
  };

  const handleDeleteConfirm = async () => {
    const id = deleteTarget.id;
    setDeleteTarget(null);
    setExitingIds(s => new Set([...s, id]));
    try { await fetch(`${API_PLAYERS}/${id}`, { method: 'DELETE' }); } finally {
      setTimeout(() => {
        setExitingIds(s => { const n = new Set(s); n.delete(id); return n; });
        fetchPlayers();
      }, 340);
    }
  };

  // Active filter chips shown below the toolbar
  const activeFilters = [
    search           && { key: 'search', label: `"${search}"`,        clear: () => { setSearch(''); setSearchInput(''); setPage(1); } },
    leagueFilter != null && { key: 'league', label: leagueOptions.find(l => l.value === leagueFilter)?.label ?? 'Liga', clear: () => { setLeagueFilter(null); setPage(1); } },
    teamFilter === 0 && { key: 'team0',  label: 'Sem time',            clear: () => { onTeamFilterChange(null); setPage(1); } },
    teamFilter > 0   && { key: 'team',   label: teams.find(t => t.id === teamFilter)?.name, clear: () => { onTeamFilterChange(null); setPage(1); } },
    filterPosition   && { key: 'pos',   label: filterPosition,          clear: () => { setFilterPosition(''); setPage(1); } },
    filterNationality && { key: 'nat',  label: filterNationality,       clear: () => { setFilterNat(''); setPage(1); } },
    (filterOvrMin !== '' || filterOvrMax !== '') && {
      key: 'ovr', label: `OVR ${filterOvrMin || 0}–${filterOvrMax || 99}`,
      clear: () => { setFilterOvrMin(''); setFilterOvrMax(''); setPage(1); },
    },
  ].filter(Boolean);

  const pageNumbers = getPageNumbers(page, totalPages);
  const rangeStart  = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const rangeEnd    = Math.min(page * LIMIT, total);

  const emptyContent = () => {
    const hasFilters = search || filterPosition || filterNationality || filterOvrMin || filterOvrMax || teamFilter != null || leagueFilter != null;
    if (hasFilters) {
      return (
        <div className="empty">
          <div className="empty-icon">🔍</div>
          <h2 className="empty-title">Nenhum jogador encontrado</h2>
          <p className="empty-desc">Nenhum jogador corresponde aos filtros ativos. Tente outros critérios.</p>
        </div>
      );
    }
    return (
      <div className="empty">
        <div className="empty-icon">👤</div>
        <h2 className="empty-title">Nenhum jogador cadastrado</h2>
        <p className="empty-desc">Comece adicionando o primeiro jogador à sua coleção.</p>
        <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
          <Ic.Plus /> Adicionar Jogador
        </button>
      </div>
    );
  };

  if (profilePlayer) {
    return <PlayerProfile player={profilePlayer} onBack={() => setProfilePlayer(null)} />;
  }

  return (
    <>
      <PlayersHighlights players={players} />

      <div className="page-toolbar">
        <div className="toolbar-left">
          <span className="page-section-title"><Ic.Person /> Jogadores</span>
          <span className="header-badge" aria-label={`${total} jogadores`}>{total.toLocaleString('pt-BR')}</span>
        </div>
        <div className="toolbar-right">
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true"><Ic.Search /></span>
            <input
              className="search-input"
              type="search"
              placeholder="Buscar jogador…"
              value={searchInput}
              onChange={e => handleSearchChange(e.target.value)}
              aria-label="Buscar jogador"
            />
          </div>
          {leagueOptions.length > 0 && (
            <div style={{ width: 185, flexShrink: 0 }}>
              <SearchableSelect
                options={leagueOptions}
                value={leagueFilter}
                onChange={(val) => { setLeagueFilter(val); setPage(1); }}
                placeholder="Todas as ligas"
                emptyLabel="Todas as ligas"
              />
            </div>
          )}
          <div style={{ width: 185, flexShrink: 0 }}>
            <SearchableSelect
              options={teamOptions}
              value={teamFilter}
              onChange={(val) => { onTeamFilterChange(val); setPage(1); }}
              placeholder="Todos os times"
              emptyLabel="Todos os times"
            />
          </div>
          {allPositions.length > 0 && (
            <div style={{ width: 160, flexShrink: 0 }}>
              <SearchableSelect
                options={positionOptions}
                value={filterPosition || null}
                onChange={(val) => { setFilterPosition(val ?? ''); setPage(1); }}
                placeholder="Todas as posições"
                emptyLabel="Todas as posições"
              />
            </div>
          )}
          {allNationalities.length > 0 && (
            <div style={{ width: 170, flexShrink: 0 }}>
              <SearchableSelect
                options={nationalityOptions}
                value={filterNationality || null}
                onChange={(val) => { setFilterNat(val ?? ''); setPage(1); }}
                placeholder="Todas as nac."
                emptyLabel="Todas as nac."
              />
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }} title="Faixa de Overall">
            <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>OVR</span>
            <input type="number" min="0" max="99" value={filterOvrMin} placeholder="0"
              onChange={e => { setFilterOvrMin(e.target.value); setPage(1); }}
              style={{ width: 42, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '4px 6px', fontSize: 12 }}
            />
            <span style={{ color: 'var(--text-secondary)' }}>–</span>
            <input type="number" min="0" max="99" value={filterOvrMax} placeholder="99"
              onChange={e => { setFilterOvrMax(e.target.value); setPage(1); }}
              style={{ width: 42, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '4px 6px', fontSize: 12 }}
            />
          </div>
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => { setSortBy(e.target.value); setPage(1); }}
            aria-label="Ordenar jogadores"
          >
            <option value="recent">Mais recente</option>
            <option value="name">Nome</option>
            <option value="goals">Mais gols</option>
            <option value="assists">Mais assistências</option>
            <option value="ovr">Maior Overall</option>
            <option value="pot">Maior Potencial</option>
            <option value="youngest">Mais jovem</option>
            <option value="oldest">Mais velho</option>
          </select>
          <button className={`btn-icon${view === 'grid' ? ' active' : ''}`} onClick={() => setView('grid')} title="Grade" aria-pressed={view === 'grid'}><Ic.Grid /></button>
          <button className={`btn-icon${view === 'list' ? ' active' : ''}`} onClick={() => setView('list')} title="Lista" aria-pressed={view === 'list'}><Ic.List /></button>
          <button className="btn-secondary" onClick={() => setImportModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Ic.Upload /> Importar JSON
          </button>
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Novo Jogador
          </button>
        </div>
      </div>

      {/* Active filter chips */}
      {activeFilters.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Filtros:</span>
          {activeFilters.map(f => (
            <button key={f.key} onClick={f.clear} style={{
              display: 'flex', alignItems: 'center', gap: 4, padding: '3px 10px',
              background: 'var(--bg-surface)', border: '1px solid var(--accent)',
              borderRadius: 20, fontSize: 12, color: 'var(--accent)', cursor: 'pointer', fontWeight: 600,
            }}>
              {f.label} <span style={{ fontSize: 15, lineHeight: 1 }}>×</span>
            </button>
          ))}
          {activeFilters.length > 1 && (
            <button
              onClick={() => {
                setSearch(''); setSearchInput(''); setFilterPosition('');
                setFilterNat(''); setFilterOvrMin(''); setFilterOvrMax('');
                setLeagueFilter(null); onTeamFilterChange(null); setPage(1);
              }}
              style={{ fontSize: 11, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: '3px 6px' }}
            >
              Limpar tudo
            </button>
          )}
        </div>
      )}

      {/* Scroll anchor + context info */}
      <div ref={listTopRef} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
        <span>
          {loading
            ? 'Carregando...'
            : total === 0
              ? 'Nenhum resultado'
              : `Mostrando ${rangeStart.toLocaleString('pt-BR')}–${rangeEnd.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} jogador(es)`}
        </span>
      </div>

      {loading ? (
        view === 'grid' ? (
          <div className="grid grid--players">
            {Array.from({ length: LIMIT }, (_, i) => <SkeletonPlayerCard key={i} />)}
          </div>
        ) : (
          <div className="spinner-wrap"><div className="spinner" /></div>
        )
      ) : players.length === 0 ? (
        emptyContent()
      ) : view === 'grid' ? (
        <div className="grid grid--players">
          {players.map((player, i) => (
            <PlayerCard
              key={player.id}
              player={player}
              index={i}
              exiting={exitingIds.has(player.id)}
              onEdit={p => setModal({ player: p })}
              onDelete={setDeleteTarget}
              onProfile={setProfilePlayer}
            />
          ))}
        </div>
      ) : (
        <div className="list-wrap">
          <table className="list-table">
            <thead>
              <tr>
                <th aria-label="Foto" />
                <th>Jogador</th>
                <th>Posições</th>
                <th>OVR</th>
                <th>POT</th>
                <th>Nacionalidade</th>
                <th>Idade</th>
                <th>Gols</th>
                <th>Assist.</th>
                <th>Ligas</th>
                <th>Time</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player, i) => (
                <PlayerRow
                  key={player.id}
                  player={player}
                  index={i}
                  exiting={exitingIds.has(player.id)}
                  onEdit={p => setModal({ player: p })}
                  onDelete={setDeleteTarget}
                  onProfile={setProfilePlayer}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination controls */}
      {!loading && totalPages > 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 20, marginBottom: 8 }}>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button onClick={() => handlePageChange(1)}           disabled={page === 1}          style={pageBtnStyle(false, page === 1)}          title="Primeira página">«</button>
            <button onClick={() => handlePageChange(page - 1)}    disabled={page === 1}          style={pageBtnStyle(false, page === 1)}          title="Anterior">‹</button>
            {pageNumbers.map((p, i) =>
              p === '...'
                ? <span key={`d${i}`} style={{ padding: '0 4px', color: 'var(--text-secondary)', fontSize: 13, userSelect: 'none' }}>…</span>
                : <button key={p} onClick={() => handlePageChange(p)} style={pageBtnStyle(p === page, false)}>{p}</button>
            )}
            <button onClick={() => handlePageChange(page + 1)}    disabled={page === totalPages} style={pageBtnStyle(false, page === totalPages)} title="Próxima">›</button>
            <button onClick={() => handlePageChange(totalPages)}   disabled={page === totalPages} style={pageBtnStyle(false, page === totalPages)} title="Última página">»</button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
            Página {page.toLocaleString('pt-BR')} de {totalPages.toLocaleString('pt-BR')}
          </div>
        </div>
      )}

      {modal !== null && (
        <PlayerModal
          player={modal.player}
          teams={teams}
          leagues={leagues}
          onClose={() => setModal(null)}
          onSave={handleSave}
          onHistoryChange={fetchPlayers}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          item={deleteTarget}
          itemLabel="Jogador"
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
      {importModal && (
        <ImportModal
          entity="players"
          existingItems={players}
          onClose={() => setImportModal(false)}
          onSuccess={() => { fetchPlayers(); fetchMeta(); }}
        />
      )}
    </>
  );
}

// ── Team Profile ──────────────────────────────────────────────────────────────

function TeamProfile({ teamId, onBack, onViewCoach }) {
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/teams/${teamId}`)
      .then(r => r.json())
      .then(data => { setTeam(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [teamId]);

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (!team) return (
    <div className="empty">
      <div className="empty-icon">🛡️</div>
      <h2 className="empty-title">Time não encontrado</h2>
      <button className="btn-secondary" style={{ marginTop: 16 }} onClick={onBack}>← Voltar</button>
    </div>
  );

  const coaches = team.coaches || [];
  const leagues = team.leagues || [];

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 0 40px' }}>
      <button className="btn-secondary" style={{ marginBottom: 24, fontSize: 13 }} onClick={onBack}>← Voltar</button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, background: 'var(--card-bg)', backdropFilter: 'blur(12px)', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid var(--card-border)' }}>
        <div style={{ width: 100, height: 100, flexShrink: 0 }}>
          {team.image_path
            ? <img src={imgSrc(team.image_path)} alt={team.name} style={{ width: 100, height: 100, objectFit: 'contain', borderRadius: 12 }} onError={e => (e.target.style.display = 'none')} />
            : <div style={{ width: 100, height: 100, background: 'var(--bg-surface-2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>🛡️</div>}
        </div>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>{team.name}</h1>
          <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14, flexWrap: 'wrap' }}>
            {team.country && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Globe />{team.country}</span>}
            {team.founded_year && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Calendar />{team.founded_year}</span>}
            <span><Ic.Person /> {team.player_count || 0} jogadores</span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {leagues.map(l => (
              <span key={l.id} className="league-badge" title={l.league_name}>
                {l.league_image && <img src={imgSrc(l.league_image)} alt="" width={13} height={13} className="badge-logo" onError={e => (e.target.style.display = 'none')} />}
                <span className="badge-text">{l.league_name}{l.champion ? ' 🏆' : ''}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {coaches.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Comissão Técnica</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
            {coaches.map(c => (
              <div
                key={c.id}
                style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 14, padding: 14, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', transition: 'border-color 0.2s ease' }}
                onClick={() => onViewCoach?.(c.id)}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(0,200,83,0.4)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--card-border)')}
              >
                {c.image_path
                  ? <img src={imgSrc(c.image_path)} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
                  : <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>📋</div>}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                  {c.country && <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{c.country}</div>}
                  {c.title_count > 0 && <div style={{ fontSize: 11, color: '#d99e16' }}>🏆 {c.title_count} título{c.title_count !== 1 ? 's' : ''}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {coaches.length === 0 && (
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>Nenhum técnico vinculado a este time.</p>
      )}
    </div>
  );
}

// ── Teams Page ────────────────────────────────────────────────────────────────

function TeamsPage({ leagues, leagueFilter, onLeagueFilterChange, onViewPlayers, onViewCoach }) {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(() => localStorage.getItem('fc-teams-view') || 'grid');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [profileTeamId, setProfileTeamId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds] = useState(new Set());
  const [importModal, setImportModal] = useState(false);

  useEffect(() => { localStorage.setItem('fc-teams-view', view); }, [view]);

  const fetchTeams = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_TEAMS);
      const data = await res.json();
      setTeams(Array.isArray(data) ? data : []);
    } catch {
      setTeams([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTeams(); }, [fetchTeams]);

  const handleSave = async (formData, id) => {
    const res = await fetch(id ? `${API_TEAMS}/${id}` : API_TEAMS, {
      method: id ? 'PUT' : 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Save failed');
    await fetchTeams();
  };

  const handleDeleteConfirm = async () => {
    const id = deleteTarget.id;
    setDeleteTarget(null);
    setExitingIds(s => new Set([...s, id]));
    try {
      await fetch(`${API_TEAMS}/${id}`, { method: 'DELETE' });
    } finally {
      setTimeout(() => {
        setTeams(prev => prev.filter(t => t.id !== id));
        setExitingIds(s => { const n = new Set(s); n.delete(id); return n; });
      }, 340);
    }
  };

  if (profileTeamId) {
    return <TeamProfile teamId={profileTeamId} onBack={() => setProfileTeamId(null)} onViewCoach={onViewCoach} />;
  }

  let filtered = teams;
  if (leagueFilter === 0) {
    filtered = filtered.filter(t => !t.leagues || t.leagues.length === 0);
  } else if (leagueFilter != null) {
    filtered = filtered.filter(t => (t.leagues || []).some(l => l.league_id === leagueFilter));
  }
  if (search) {
    filtered = filtered.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));
  }

  const emptyContent = () => {
    if (search) {
      return (
        <div className="empty">
          <div className="empty-icon">🔍</div>
          <h2 className="empty-title">Nenhum time encontrado</h2>
          <p className="empty-desc">Nenhum time corresponde a &ldquo;{search}&rdquo;. Tente outro termo.</p>
        </div>
      );
    }
    if (leagueFilter != null) {
      const lgName = leagueFilter === 0 ? 'sem liga' : (leagues.find(l => l.id === leagueFilter)?.name ?? 'esta liga');
      return (
        <div className="empty">
          <div className="empty-icon">🛡️</div>
          <h2 className="empty-title">Nenhum time aqui</h2>
          <p className="empty-desc">Não há times cadastrados {leagueFilter === 0 ? 'sem liga' : `na liga ${lgName}`}.</p>
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Adicionar Time
          </button>
        </div>
      );
    }
    return (
      <div className="empty">
        <div className="empty-icon">🛡️</div>
        <h2 className="empty-title">Nenhum time cadastrado</h2>
        <p className="empty-desc">Comece adicionando o primeiro time à sua coleção.</p>
        <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
          <Ic.Plus /> Adicionar Time
        </button>
      </div>
    );
  };

  return (
    <>
      <div className="page-toolbar">
        <div className="toolbar-left">
          <span className="page-section-title"><Ic.Shield /> Times</span>
          <span className="header-badge" aria-label={`${teams.length} times`}>{teams.length}</span>
        </div>
        <div className="toolbar-right">
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true"><Ic.Search /></span>
            <input
              className="search-input"
              type="search"
              placeholder="Buscar time…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Buscar time"
            />
          </div>
          <select
            className="filter-select"
            value={leagueFilter == null ? '' : leagueFilter === 0 ? '0' : String(leagueFilter)}
            onChange={e => {
              const v = e.target.value;
              onLeagueFilterChange(v === '' ? null : v === '0' ? 0 : parseInt(v));
            }}
            aria-label="Filtrar por liga"
          >
            <option value="">Todas as ligas</option>
            <option value="0">Sem liga</option>
            {leagues.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button
            className={`btn-icon${view === 'grid' ? ' active' : ''}`}
            onClick={() => setView('grid')}
            title="Grade"
            aria-pressed={view === 'grid'}
          >
            <Ic.Grid />
          </button>
          <button
            className={`btn-icon${view === 'list' ? ' active' : ''}`}
            onClick={() => setView('list')}
            title="Lista"
            aria-pressed={view === 'list'}
          >
            <Ic.List />
          </button>
          <button className="btn-secondary" onClick={() => setImportModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Ic.Upload /> Importar JSON
          </button>
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Novo Time
          </button>
        </div>
      </div>

      {loading ? (
        view === 'grid' ? (
          <div className="grid">
            {Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="spinner-wrap"><div className="spinner" /></div>
        )
      ) : filtered.length === 0 ? (
        emptyContent()
      ) : view === 'grid' ? (
        <div className="grid">
          {filtered.map((team, i) => (
            <TeamCard
              key={team.id}
              team={team}
              index={i}
              exiting={exitingIds.has(team.id)}
              onEdit={t => setModal({ team: t })}
              onDelete={setDeleteTarget}
              onViewPlayers={onViewPlayers}
              onProfile={setProfileTeamId}
            />
          ))}
        </div>
      ) : (
        <div className="list-wrap">
          <table className="list-table">
            <thead>
              <tr>
                <th aria-label="Escudo" />
                <th>Time</th>
                <th>País</th>
                <th>Fundação</th>
                <th>Ligas</th>
                <th>Jogadores</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((team, i) => (
                <TeamRow
                  key={team.id}
                  team={team}
                  index={i}
                  exiting={exitingIds.has(team.id)}
                  onEdit={t => setModal({ team: t })}
                  onDelete={setDeleteTarget}
                  onViewPlayers={onViewPlayers}
                  onProfile={setProfileTeamId}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal !== null && (
        <TeamModal
          team={modal.team}
          leagues={leagues}
          onClose={() => setModal(null)}
          onSave={handleSave}
          onHistoryChange={fetchTeams}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          item={deleteTarget}
          itemLabel="Time"
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
      {importModal && (
        <ImportModal
          entity="teams"
          existingItems={teams}
          onClose={() => setImportModal(false)}
          onSuccess={fetchTeams}
        />
      )}
    </>
  );
}

// ── Weekly Highlights — Modal de criação/edição de semana ────────────────────

function WeekHighlightFormModal({ leagueId, highlight, onClose, onSaved }) {
  const [form, setForm] = useState({
    week_label: highlight?.week_label ?? '',
    week_start: highlight?.week_start ? highlight.week_start.slice(0, 10) : '',
    week_end: highlight?.week_end ? highlight.week_end.slice(0, 10) : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.week_label.trim()) { setError('O rótulo da semana é obrigatório.'); return; }
    setSaving(true); setError('');
    const body = { week_label: form.week_label.trim(), week_start: form.week_start || null, week_end: form.week_end || null };
    try {
      const url = highlight
        ? `/api/leagues/${leagueId}/highlights/${highlight.id}`
        : `/api/leagues/${leagueId}/highlights`;
      const res = await fetch(url, { method: highlight ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erro ao salvar.'); setSaving(false); return; }
      onSaved(data);
      onClose();
    } catch { setError('Erro ao salvar. Tente novamente.'); setSaving(false); }
  };

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h2 className="modal-title">{highlight ? 'Editar Semana' : 'Nova Semana de Destaque'}</h2>
          <button className="modal-close" onClick={onClose}><Ic.X /></button>
        </div>
        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="wh-label">Rótulo da Semana *</label>
            <input id="wh-label" className="form-input" value={form.week_label} onChange={set('week_label')} placeholder='Ex: Rodada 12 ou "08/05 - 14/05"' autoFocus />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="wh-start">Data Início</label>
              <input id="wh-start" className="form-input" type="date" value={form.week_start} onChange={set('week_start')} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="wh-end">Data Fim</label>
              <input id="wh-end" className="form-input" type="date" value={form.week_end} onChange={set('week_end')} />
            </div>
          </div>
          {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={saving} onClick={addRipple}>
              <Ic.Plus />{saving ? 'Salvando…' : highlight ? 'Salvar' : 'Criar semana'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Weekly Highlights — Modal de gestão de jogadores ────────────────────────

function MiniPlayerPhoto({ src, alt, size = 36 }) {
  const { resolved, handleError } = useSafeImg(src, FB_PERSON);
  if (!src) return <div style={{ width: size, height: size, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.45, flexShrink: 0 }}>👤</div>;
  return <img src={resolved} alt={alt} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} onError={handleError} />;
}

function WeekHighlightPlayersModal({ leagueId, highlight, onClose, onChanged }) {
  const [slots, setSlots] = useState({}); // position → player data
  const [allPlayers, setAllPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [addForm, setAddForm] = useState({ position: '', note: '' });
  const [editingNote, setEditingNote] = useState(null); // position
  const [noteForm, setNoteForm] = useState('');
  const [dragSrc, setDragSrc] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    const [hlRes, playersRes, teamsRes] = await Promise.all([
      fetch(`/api/highlights/${highlight.id}/players`),
      fetch('/api/players'),
      fetch('/api/teams'),
    ]);
    const hlData = await hlRes.json();
    const playersData = await playersRes.json();
    const teamsData = await teamsRes.json();
    const slotsMap = {};
    (hlData.players || []).forEach(p => { slotsMap[p.position_in_list] = p; });
    setSlots(slotsMap);
    setAllPlayers(Array.isArray(playersData) ? playersData : []);
    setTeams(Array.isArray(teamsData) ? teamsData : []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [highlight.id]);

  const slotPlayerIds = Object.values(slots).map(s => s.player_id);
  const firstEmpty = Array.from({ length: 10 }, (_, i) => i + 1).find(p => !slots[p]) || '';

  const filteredPlayers = allPlayers.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    const matchTeam = !teamFilter || p.team_id === parseInt(teamFilter);
    return matchSearch && matchTeam;
  });

  const handleAddPlayer = async () => {
    const pos = parseInt(addForm.position);
    if (!selectedPlayer || !pos) { setError('Selecione um jogador e uma posição.'); return; }
    setSaving(true); setError('');
    const res = await fetch(`/api/highlights/${highlight.id}/players`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_id: selectedPlayer.id, position_in_list: pos, note: addForm.note || null }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Erro ao adicionar.'); setSaving(false); return; }
    setSlots(prev => ({ ...prev, [pos]: { position_in_list: pos, note: addForm.note || null, player_id: selectedPlayer.id, player_name: selectedPlayer.name, player_image: selectedPlayer.image_path, player_goals: selectedPlayer.goals, player_assists: selectedPlayer.assists, team_id: selectedPlayer.team_id, team_name: selectedPlayer.team_name, team_image: selectedPlayer.team_image } }));
    setSelectedPlayer(null); setAddForm({ position: '', note: '' }); setSaving(false);
    onChanged();
  };

  const handleRemove = async (pos) => {
    const player = slots[pos];
    if (!player) return;
    await fetch(`/api/highlights/${highlight.id}/players/${player.player_id}`, { method: 'DELETE' });
    setSlots(prev => { const n = { ...prev }; delete n[pos]; return n; });
    onChanged();
  };

  const handleSaveNote = async (pos) => {
    const player = slots[pos];
    if (!player) return;
    await fetch(`/api/highlights/${highlight.id}/players/${player.player_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: noteForm || null }),
    });
    setSlots(prev => ({ ...prev, [pos]: { ...prev[pos], note: noteForm || null } }));
    setEditingNote(null);
    onChanged();
  };

  const handleDragStart = (e, pos) => { if (!slots[pos]) { e.preventDefault(); return; } setDragSrc(pos); e.dataTransfer.effectAllowed = 'move'; };
  const handleDragOver = (e, pos) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDragOver(pos); };
  const handleDragLeave = () => setDragOver(null);

  const handleDrop = async (e, targetPos) => {
    e.preventDefault(); setDragOver(null);
    if (dragSrc === null || dragSrc === targetPos) { setDragSrc(null); return; }
    const srcPlayer = slots[dragSrc];
    const tgtPlayer = slots[targetPos];
    // optimistic update
    setSlots(prev => {
      const n = { ...prev };
      if (srcPlayer) n[targetPos] = { ...srcPlayer, position_in_list: targetPos };
      else delete n[targetPos];
      if (tgtPlayer) n[dragSrc] = { ...tgtPlayer, position_in_list: dragSrc };
      else delete n[dragSrc];
      return n;
    });
    setDragSrc(null);
    if (srcPlayer && tgtPlayer) {
      await fetch(`/api/highlights/${highlight.id}/swap-positions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_id_a: srcPlayer.player_id, player_id_b: tgtPlayer.player_id }),
      });
    } else if (srcPlayer && !tgtPlayer) {
      await fetch(`/api/highlights/${highlight.id}/players/${srcPlayer.player_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ position_in_list: targetPos }),
      });
    }
    onChanged();
  };

  const periodLabel = (wh) => {
    if (!wh.week_start && !wh.week_end) return null;
    const fmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '?';
    return `${fmt(wh.week_start)} → ${fmt(wh.week_end)}`;
  };

  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal wh-players-modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{highlight.week_label}</h2>
            {periodLabel(highlight) && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{periodLabel(highlight)}</div>}
          </div>
          <button className="modal-close" onClick={onClose}><Ic.X /></button>
        </div>

        {loading ? (
          <div className="modal-body"><div className="spinner-wrap"><div className="spinner" /></div></div>
        ) : (
          <div className="modal-body wh-players-body">
            {/* ── Left: slots ── */}
            <div className="wh-slots-col">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                {Object.keys(slots).length}/10 jogadores
              </div>
              {Array.from({ length: 10 }, (_, i) => i + 1).map(pos => {
                const player = slots[pos];
                const isDragTarget = dragOver === pos;
                const isDragSrc = dragSrc === pos;
                return (
                  <div
                    key={pos}
                    className={`wh-slot${player ? ' wh-slot--filled' : ' wh-slot--empty'}${isDragTarget ? ' wh-slot--dragover' : ''}${isDragSrc ? ' wh-slot--dragging' : ''}`}
                    draggable={!!player}
                    onDragStart={e => handleDragStart(e, pos)}
                    onDragOver={e => handleDragOver(e, pos)}
                    onDragLeave={handleDragLeave}
                    onDrop={e => handleDrop(e, pos)}
                    onDragEnd={() => { setDragSrc(null); setDragOver(null); }}
                    onClick={() => { if (!player) { setAddForm(f => ({ ...f, position: String(pos) })); setSelectedPlayer(null); } }}
                  >
                    <span className="wh-slot-num">{pos}</span>
                    {player ? (
                      <>
                        <MiniPlayerPhoto src={player.player_image} alt={player.player_name} size={34} />
                        <div className="wh-slot-info">
                          <span className="wh-slot-name">{player.player_name}</span>
                          {player.team_name && <span className="wh-slot-team">{player.team_name}</span>}
                          {editingNote === pos ? (
                            <div style={{ display: 'flex', gap: 4, marginTop: 3 }} onClick={e => e.stopPropagation()}>
                              <input className="form-input" style={{ fontSize: 11, padding: '2px 6px', height: 24 }}
                                value={noteForm} onChange={e => setNoteForm(e.target.value)}
                                placeholder="Observação…" autoFocus onKeyDown={e => { if (e.key === 'Enter') handleSaveNote(pos); if (e.key === 'Escape') setEditingNote(null); }} />
                              <button className="card-action-btn edit" onClick={() => handleSaveNote(pos)} style={{ width: 24, height: 24 }}>✓</button>
                            </div>
                          ) : (
                            player.note && <span className="wh-slot-note">"{player.note}"</span>
                          )}
                        </div>
                        <div className="wh-slot-actions" onClick={e => e.stopPropagation()}>
                          <button className="card-action-btn edit" title="Editar nota" onClick={() => { setEditingNote(pos); setNoteForm(player.note || ''); }}>
                            <Ic.Edit />
                          </button>
                          <button className="card-action-btn del" title="Remover" onClick={() => handleRemove(pos)}>
                            <Ic.Trash />
                          </button>
                        </div>
                        {!!player && <span className="wh-drag-hint"><Ic.DragHandle /></span>}
                      </>
                    ) : (
                      <span className="wh-slot-empty-label">+ Adicionar</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* ── Right: search ── */}
            <div className="wh-search-col">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                Adicionar Jogador
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                <div className="search-wrap" style={{ width: '100%' }}>
                  <span className="search-icon"><Ic.Search /></span>
                  <input className="search-input" style={{ width: '100%' }} placeholder="Buscar jogador…" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="filter-select" style={{ fontSize: 12 }} value={teamFilter} onChange={e => setTeamFilter(e.target.value)}>
                  <option value="">Todos os times</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>

              {selectedPlayer && (
                <div className="wh-add-form">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <MiniPlayerPhoto src={selectedPlayer.image_path} alt={selectedPlayer.name} size={30} />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{selectedPlayer.name}</span>
                    <button className="card-action-btn" style={{ marginLeft: 'auto' }} onClick={() => setSelectedPlayer(null)}><Ic.X /></button>
                  </div>
                  <div className="form-row" style={{ gap: 8, marginBottom: 8 }}>
                    <div className="form-group" style={{ flex: '0 0 90px' }}>
                      <label className="form-label" style={{ fontSize: 11 }}>Posição</label>
                      <select className="form-input" style={{ fontSize: 12 }} value={addForm.position} onChange={e => setAddForm(f => ({ ...f, position: e.target.value }))}>
                        <option value="">—</option>
                        {Array.from({ length: 10 }, (_, i) => i + 1).map(p => (
                          <option key={p} value={p} disabled={!!slots[p]}>{p}{slots[p] ? ' (ocupada)' : ''}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: 11 }}>Nota (opcional)</label>
                      <input className="form-input" style={{ fontSize: 12 }} placeholder='Ex: Hat-trick…' value={addForm.note} onChange={e => setAddForm(f => ({ ...f, note: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter') handleAddPlayer(); }} />
                    </div>
                  </div>
                  {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 8 }}>{error}</p>}
                  <button className="btn-primary" style={{ width: '100%', fontSize: 12 }} onClick={handleAddPlayer} disabled={saving}>
                    <Ic.Plus /> {saving ? 'Adicionando…' : 'Adicionar à lista'}
                  </button>
                </div>
              )}

              <div className="wh-player-list">
                {filteredPlayers.length === 0 && <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Nenhum jogador encontrado.</p>}
                {filteredPlayers.map(p => {
                  const inList = slotPlayerIds.includes(p.id);
                  const isSelected = selectedPlayer?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`wh-player-item${inList ? ' wh-player-item--in-list' : ''}${isSelected ? ' wh-player-item--selected' : ''}`}
                      onClick={() => { if (!inList) { setSelectedPlayer(p); setAddForm(f => ({ ...f, position: String(firstEmpty) })); setError(''); } }}
                    >
                      <MiniPlayerPhoto src={p.image_path} alt={p.name} size={30} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                        {p.team_name && <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{p.team_name}</div>}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)', flexShrink: 0 }}>
                        {inList ? <span style={{ color: 'var(--accent)' }}>✓</span> : `⚽${p.goals} 🅰️${p.assists}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Weekly Highlights — Tab dentro do perfil de liga ─────────────────────────

function StackedAvatars({ players }) {
  const shown = players.slice(0, 5);
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {shown.map((p, i) => (
        <div key={i} style={{ marginLeft: i === 0 ? 0 : -8, zIndex: shown.length - i, borderRadius: '50%', border: '2px solid var(--card-bg)' }}>
          <MiniPlayerPhoto src={p.player_image} alt={p.player_name} size={26} />
        </div>
      ))}
    </div>
  );
}

function WeeklyHighlightsTab({ leagueId, onCountChange }) {
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formModal, setFormModal] = useState(null); // null | {} | {highlight}
  const [playersModal, setPlayersModal] = useState(null); // null | {highlight}
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchHighlights = async () => {
    setLoading(true);
    const res = await fetch(`/api/leagues/${leagueId}/highlights`);
    const data = await res.json();
    setHighlights(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => { fetchHighlights(); }, [leagueId]);

  const handleDelete = async () => {
    await fetch(`/api/leagues/${leagueId}/highlights/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await fetchHighlights();
    onCountChange?.();
  };

  const periodLabel = (hl) => {
    if (!hl.week_start && !hl.week_end) return null;
    const fmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '?';
    return `${fmt(hl.week_start)} → ${fmt(hl.week_end)}`;
  };

  // Fetch full players data for the players modal highlight
  const openPlayersModal = async (hl) => {
    const res = await fetch(`/api/highlights/${hl.id}/players`);
    const data = await res.json();
    setPlayersModal(data.highlight || hl);
  };

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button className="btn-primary" style={{ fontSize: 13 }} onClick={() => setFormModal({})}>
          <Ic.Plus /> Nova Semana
        </button>
      </div>

      {highlights.length === 0 && (
        <div className="empty" style={{ marginTop: 20 }}>
          <div className="empty-icon">🌟</div>
          <h2 className="empty-title">Nenhuma semana de destaques</h2>
          <p className="empty-desc">Crie a primeira lista semanal de melhores jogadores desta liga.</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {highlights.map(hl => (
          <div key={hl.id} className="wh-week-card">
            <div className="wh-week-card-left">
              <div className="wh-week-label">{hl.week_label}</div>
              {periodLabel(hl) && <div className="wh-week-period">{periodLabel(hl)}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                {(hl.players || []).length > 0 && <StackedAvatars players={hl.players || []} />}
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{hl.player_count || 0}/10 jogadores</span>
              </div>
            </div>
            <div className="wh-week-card-actions">
              <button className="btn-secondary" style={{ fontSize: 12, padding: '5px 12px' }} onClick={() => openPlayersModal(hl)}>
                Ver
              </button>
              <button className="card-action-btn edit" title="Editar semana" onClick={() => setFormModal({ highlight: hl })}>
                <Ic.Edit />
              </button>
              <button className="card-action-btn del" title="Excluir semana" onClick={() => setDeleteTarget(hl)}>
                <Ic.Trash />
              </button>
            </div>
          </div>
        ))}
      </div>

      {formModal !== null && (
        <WeekHighlightFormModal
          leagueId={leagueId}
          highlight={formModal.highlight ?? null}
          onClose={() => setFormModal(null)}
          onSaved={async () => { await fetchHighlights(); onCountChange?.(); }}
        />
      )}

      {playersModal && (
        <WeekHighlightPlayersModal
          leagueId={leagueId}
          highlight={playersModal}
          onClose={() => setPlayersModal(null)}
          onChanged={async () => { await fetchHighlights(); onCountChange?.(); }}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          item={{ name: deleteTarget.week_label }}
          itemLabel="Semana"
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ── Import Modal (extracted to ./components/ImportModal.jsx) ──────────────────


// ── League Awards ─────────────────────────────────────────────────────────────

const CATEGORY_META = {
  top_scorers:     { label: 'Artilheiros',           icon: '⚽', statLabel: 'gols',          statSuffix: '⚽', color: '#00c853' },
  top_assists:     { label: 'Assistências',           icon: '🅰️', statLabel: 'assist.',        statSuffix: '🅰️', color: '#2979ff' },
  top_goalkeepers: { label: 'Goleiros Menos Vazados', icon: '🧤', statLabel: 'gols sofridos',  statSuffix: '🧤', color: '#ffab00' },
};

const POSITION_BADGE_STYLE = [
  { background: 'linear-gradient(135deg,#f6d365,#fda085)', color: '#3b2800' },
  { background: 'linear-gradient(135deg,#e0e0e0,#9e9e9e)', color: '#1a1a1a' },
  { background: 'linear-gradient(135deg,#d4a574,#8b6343)', color: '#fff' },
  { background: 'var(--bg-surface-2)', color: 'var(--text-secondary)' },
  { background: 'var(--bg-surface-2)', color: 'var(--text-secondary)' },
];

function AwardRankingModal({ categoryId, category, season, leagueId, onClose, onChanged }) {
  const meta = CATEGORY_META[category];
  const [entries, setEntries] = useState([]);
  const [allPlayers, setAllPlayers] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [addingPlayer, setAddingPlayer] = useState(null);
  const [addPos, setAddPos] = useState('');
  const [addStat, setAddStat] = useState('');
  const [editSlot, setEditSlot] = useState(null);
  const [editStat, setEditStat] = useState('');

  const fetchData = async () => {
    const [awardData, players] = await Promise.all([
      fetch(`/api/leagues/${leagueId}/awards?season=${encodeURIComponent(season)}`).then(r => r.json()),
      fetch('/api/players').then(r => r.json()),
    ]);
    const catData = awardData[category];
    setEntries(catData?.entries || []);
    const list = Array.isArray(players) ? players : [];
    setAllPlayers(list);
    const teamMap = new Map();
    list.forEach(p => { if (p.team_id && p.team_name) teamMap.set(p.team_id, p.team_name); });
    setAllTeams([...teamMap.entries()].map(([id, name]) => ({ id, name })));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [categoryId, category, season, leagueId]);

  const entryMap = Object.fromEntries(entries.map(e => [e.player_id, e]));
  const usedPositions = new Set(entries.map(e => e.position));
  const availablePositions = [1, 2, 3, 4, 5].filter(p => !usedPositions.has(p));
  const slots = [1, 2, 3, 4, 5].map(pos => ({ position: pos, entry: entries.find(e => e.position === pos) || null }));

  const filteredPlayers = allPlayers.filter(p => {
    const matchName = !search || p.name.toLowerCase().includes(search.toLowerCase());
    const matchTeam = !teamFilter || String(p.team_id) === teamFilter;
    return matchName && matchTeam;
  });

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handlePlayerClick = (player) => {
    if (entryMap[player.id]) return;
    if (entries.length >= 5) return showToast('Ranking já está completo (5/5)');
    setAddingPlayer(player);
    setAddPos(availablePositions[0] ? String(availablePositions[0]) : '');
    setAddStat('');
  };

  const handleConfirmAdd = async () => {
    if (!addPos || addStat === '') return showToast('Preencha posição e ' + meta.statLabel);
    setSaving(true);
    try {
      const res = await fetch(`/api/award-categories/${categoryId}/entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_id: addingPlayer.id, position_in_ranking: parseInt(addPos), stat_value: parseInt(addStat) }),
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'Erro ao adicionar');
      setAddingPlayer(null);
      await fetchData();
      onChanged?.();
    } catch { showToast('Erro de conexão'); }
    finally { setSaving(false); }
  };

  const handleRemove = async (playerId) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/award-categories/${categoryId}/entries/${playerId}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json(); return showToast(d.error || 'Erro'); }
      if (editSlot !== null) setEditSlot(null);
      await fetchData();
      onChanged?.();
    } catch { showToast('Erro de conexão'); }
    finally { setSaving(false); }
  };

  const handleEditSave = async (playerId) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/award-categories/${categoryId}/entries/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stat_value: parseInt(editStat) }),
      });
      if (!res.ok) { const d = await res.json(); return showToast(d.error || 'Erro'); }
      setEditSlot(null);
      await fetchData();
      onChanged?.();
    } catch { showToast('Erro de conexão'); }
    finally { setSaving(false); }
  };

  const inputSt = { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 10px', color: 'var(--text)', fontSize: 13, outline: 'none', width: '100%' };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: 'var(--card-bg)', borderRadius: 18, width: '100%', maxWidth: 740, maxHeight: '92vh', display: 'flex', flexDirection: 'column', border: `1px solid ${meta.color}50`, backdropFilter: 'blur(16px)', boxShadow: '0 8px 40px rgba(0,0,0,0.5)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${meta.color}30` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>{meta.icon}</span>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{meta.label}</h2>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{season} · {entries.length}/5 jogadores</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}><Ic.X /></button>
        </div>

        {loading
          ? <div className="spinner-wrap"><div className="spinner" /></div>
          : (
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>
              {/* Left: 5 ranked slots */}
              <div style={{ width: '52%', borderRight: '1px solid var(--border)', overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Ranking atual</div>
                {slots.map(({ position, entry }) => {
                  const badge = POSITION_BADGE_STYLE[position - 1];
                  const isEditing = editSlot === position;
                  return (
                    <div key={position} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      border: entry ? `1px solid ${meta.color}35` : '1px dashed var(--border)',
                      borderRadius: 12, padding: '9px 12px',
                      background: entry ? `${meta.color}08` : 'transparent', minHeight: 54,
                    }}>
                      <div style={{ ...badge, width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                        {position}º
                      </div>
                      {entry ? (
                        <>
                          <MiniPlayerPhoto src={entry.player_image} alt={entry.player_name} size={36} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{entry.player_name}</div>
                            {entry.team_name && <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{entry.team_name}</div>}
                          </div>
                          {isEditing ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                              <input autoFocus type="number" min="0" value={editStat}
                                onChange={ev => setEditStat(ev.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleEditSave(entry.player_id); if (e.key === 'Escape') setEditSlot(null); }}
                                style={{ ...inputSt, width: 68, textAlign: 'center', padding: '4px 6px' }} />
                              <button onClick={() => handleEditSave(entry.player_id)} disabled={saving}
                                style={{ background: meta.color, color: '#fff', border: 'none', borderRadius: 6, padding: '4px 9px', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>OK</button>
                              <button onClick={() => setEditSlot(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 2 }}><Ic.X /></button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                              <span onClick={() => { setEditSlot(position); setEditStat(String(entry.stat_value)); }}
                                style={{ fontSize: 13, fontWeight: 700, color: meta.color, cursor: 'pointer', padding: '2px 7px', borderRadius: 6, border: `1px solid ${meta.color}40` }}
                                title="Clique para editar">
                                {entry.stat_value} {meta.statSuffix}
                              </span>
                              <button onClick={() => handleRemove(entry.player_id)} disabled={saving}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 2, opacity: saving ? 0.4 : 1 }}>
                                <Ic.X />
                              </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic' }}>— vazio —</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Right: player search */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', pointerEvents: 'none' }}><Ic.Search /></span>
                    <input type="text" placeholder="Buscar jogador…" value={search}
                      onChange={e => setSearch(e.target.value)}
                      style={{ ...inputSt, paddingLeft: 30 }} />
                  </div>
                  <select value={teamFilter} onChange={e => setTeamFilter(e.target.value)} style={inputSt}>
                    <option value="">Todos os times</option>
                    {allTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>

                <div style={{ overflowY: 'auto', flex: 1, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {filteredPlayers.length === 0
                    ? <p style={{ fontSize: 12, color: 'var(--text-secondary)', textAlign: 'center', padding: '24px 0' }}>Nenhum jogador encontrado</p>
                    : filteredPlayers.map(p => {
                      const inRanking = !!entryMap[p.id];
                      const isAdding = addingPlayer?.id === p.id;
                      return (
                        <div key={p.id}>
                          <div onClick={() => !inRanking && handlePlayerClick(p)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
                              borderRadius: 10,
                              border: isAdding ? `1px solid ${meta.color}` : '1px solid var(--border)',
                              background: isAdding ? `${meta.color}12` : 'var(--bg-surface)',
                              cursor: inRanking ? 'default' : 'pointer',
                              opacity: inRanking ? 0.5 : 1, transition: 'border-color 0.15s',
                            }}>
                            <MiniPlayerPhoto src={p.image_path} alt={p.name} size={30} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                              {p.team_name && <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{p.team_name}</div>}
                            </div>
                            <div style={{ flexShrink: 0, fontSize: 11, color: 'var(--text-secondary)' }}>
                              {inRanking
                                ? <span style={{ color: meta.color, fontWeight: 700, fontSize: 13 }}>✓</span>
                                : <span>⚽{p.goals} 🅰️{p.assists}</span>}
                            </div>
                          </div>
                          {isAdding && (
                            <div style={{ margin: '0 2px 4px', padding: '10px 12px', background: `${meta.color}10`, borderRadius: '0 0 10px 10px', border: `1px solid ${meta.color}30`, borderTop: 'none', display: 'flex', flexDirection: 'column', gap: 7 }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: meta.color }}>{p.name}</div>
                              <div style={{ display: 'flex', gap: 7 }}>
                                <select value={addPos} onChange={e => setAddPos(e.target.value)} style={{ ...inputSt, flex: 1, fontSize: 12, padding: '5px 8px' }}>
                                  <option value="">Posição…</option>
                                  {availablePositions.map(pos => <option key={pos} value={pos}>{pos}º lugar</option>)}
                                </select>
                                <input autoFocus type="number" min="0" placeholder={meta.statLabel}
                                  value={addStat} onChange={e => setAddStat(e.target.value)}
                                  onKeyDown={e => e.key === 'Enter' && handleConfirmAdd()}
                                  style={{ ...inputSt, flex: 1, fontSize: 12, padding: '5px 8px' }} />
                              </div>
                              {category === 'top_goalkeepers' && (
                                <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontStyle: 'italic' }}>⚠️ Gols sofridos — menor valor = melhor colocação</div>
                              )}
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button onClick={() => setAddingPlayer(null)} style={{ flex: 1, padding: '5px 0', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 7, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Cancelar</button>
                                <button onClick={handleConfirmAdd} disabled={saving} style={{ flex: 1, padding: '5px 0', background: meta.color, border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 12, color: '#fff', fontWeight: 700, opacity: saving ? 0.7 : 1 }}>Confirmar</button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
      </div>
      {toast && <Toast message={toast} onDismiss={() => setToast('')} />}
    </div>
  );
}

function LeagueAwardsTab({ leagueId }) {
  const [seasons, setSeasons] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [awardData, setAwardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [addSeasonModal, setAddSeasonModal] = useState(false);
  const [newSeasonName, setNewSeasonName] = useState('');
  const [editingCat, setEditingCat] = useState(null); // { categoryId, category }
  const [toast, setToast] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importAwardsModal, setImportAwardsModal] = useState(false);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchSeasons = async () => {
    try {
      const res = await fetch(`/api/leagues/${leagueId}/awards`);
      const data = await res.json();
      setSeasons(Array.isArray(data) ? data : []);
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  };

  const fetchDetail = async (season) => {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/leagues/${leagueId}/awards?season=${encodeURIComponent(season)}`);
      const data = await res.json();
      setAwardData(data);
    } catch { /* ignore */ }
    finally { setLoadingDetail(false); }
  };

  useEffect(() => {
    setLoading(true);
    fetchSeasons().then(list => {
      if (list.length > 0) {
        setSelectedSeason(list[0].season);
        fetchDetail(list[0].season);
      }
      setLoading(false);
    });
  }, [leagueId]);

  const handleSelectSeason = (season) => {
    setSelectedSeason(season);
    fetchDetail(season);
  };

  const handleAddSeason = async () => {
    const name = newSeasonName.trim();
    if (!name) return showToast('Informe o nome da temporada');

    // Create all 3 categories for the new season
    const categories = ['top_scorers', 'top_assists', 'top_goalkeepers'];
    try {
      for (const cat of categories) {
        await fetch(`/api/leagues/${leagueId}/awards`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ season: name, category: cat }),
        });
      }
      setNewSeasonName('');
      setAddSeasonModal(false);
      const list = await fetchSeasons();
      setSelectedSeason(name);
      if (list.find(s => s.season === name)) fetchDetail(name);
    } catch { showToast('Erro ao criar temporada'); }
  };

  const handleDeleteSeason = async () => {
    if (!selectedSeason) return;
    try {
      await fetch(`/api/leagues/${leagueId}/award-seasons`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ season: selectedSeason }),
      });
      setConfirmDelete(false);
      const list = await fetchSeasons();
      if (list.length > 0) {
        setSelectedSeason(list[0].season);
        fetchDetail(list[0].season);
      } else {
        setSelectedSeason(null);
        setAwardData(null);
      }
    } catch { showToast('Erro ao excluir temporada'); }
  };

  const handleCategoryChanged = async () => {
    if (selectedSeason) await fetchDetail(selectedSeason);
    await fetchSeasons();
  };

  const inputStyle = {
    background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8,
    padding: '8px 12px', color: 'var(--text)', fontSize: 14, outline: 'none', width: '100%',
  };

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;

  return (
    <div>
      {/* Season selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {seasons.map(s => (
          <button key={s.season} onClick={() => handleSelectSeason(s.season)}
            style={{
              padding: '6px 14px', borderRadius: 20, border: '1px solid',
              borderColor: selectedSeason === s.season ? 'var(--accent)' : 'var(--border)',
              background: selectedSeason === s.season ? 'var(--accent)' : 'var(--bg-surface)',
              color: selectedSeason === s.season ? '#fff' : 'var(--text)',
              fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.15s',
            }}>
            {s.season}
          </button>
        ))}
        <button onClick={() => setAddSeasonModal(true)}
          style={{ padding: '6px 14px', borderRadius: 20, border: '1px dashed var(--border)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Ic.Plus /> Temporada
        </button>
        <button onClick={() => setImportAwardsModal(true)}
          style={{ padding: '6px 14px', borderRadius: 20, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Ic.Upload /> Importar JSON
        </button>
        {selectedSeason && (
          <button onClick={() => setConfirmDelete(true)}
            style={{ marginLeft: 'auto', padding: '6px 12px', borderRadius: 20, border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
            Excluir temporada
          </button>
        )}
      </div>

      {/* Empty state */}
      {seasons.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏅</div>
          <p style={{ fontSize: 14, marginBottom: 16 }}>Nenhuma temporada de prêmios cadastrada.</p>
          <button onClick={() => setAddSeasonModal(true)} className="btn-primary" style={{ fontSize: 13 }}>
            + Adicionar Temporada
          </button>
        </div>
      )}

      {/* Rankings grid */}
      {selectedSeason && awardData && !loadingDetail && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {(['top_scorers', 'top_assists', 'top_goalkeepers']).map(cat => {
            const meta = CATEGORY_META[cat];
            const catData = awardData[cat];
            const entries = catData?.entries || [];
            const categoryId = catData?.category_id;
            const filledByPos = Object.fromEntries(entries.map(e => [e.position, e]));
            return (
              <div key={cat} style={{
                background: 'var(--card-bg)',
                border: `1px solid ${meta.color}45`,
                borderTop: `3px solid ${meta.color}`,
                borderRadius: 14, padding: 16,
                display: 'flex', flexDirection: 'column', gap: 0,
              }}>
                {/* Card header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>{meta.icon} {meta.label}</h3>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{entries.length}/5 jogadores</div>
                  </div>
                  {categoryId && (
                    <button onClick={() => setEditingCat({ categoryId, category: cat })}
                      style={{ background: `${meta.color}18`, border: `1px solid ${meta.color}40`, borderRadius: 8, padding: '5px 11px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: meta.color, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Ic.Edit /> Editar
                    </button>
                  )}
                </div>

                {/* 5 position rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((pos, idx) => {
                    const e = filledByPos[pos];
                    const badge = POSITION_BADGE_STYLE[pos - 1];
                    return (
                      <div key={pos} style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '7px 10px', borderRadius: 10,
                        background: e ? `${meta.color}08` : 'transparent',
                        border: e ? `1px solid ${meta.color}20` : '1px dashed rgba(128,128,128,0.2)',
                        animation: `cardEnter 0.3s ease both`,
                        animationDelay: `${idx * 60}ms`,
                      }}>
                        <div style={{ ...badge, width: 26, height: 26, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                          {pos}º
                        </div>
                        {e ? (
                          <>
                            <MiniPlayerPhoto src={e.player_image} alt={e.player_name} size={32} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.player_name}</div>
                              {e.team_name && <div style={{ fontSize: 10, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.team_name}</div>}
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 800, color: meta.color, whiteSpace: 'nowrap', flexShrink: 0 }}>
                              {e.stat_value} {meta.statSuffix}
                            </span>
                          </>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic', flex: 1 }}>—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {loadingDetail && <div className="spinner-wrap"><div className="spinner" /></div>}

      {/* Add Season Modal */}
      {addSeasonModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: 'var(--card-bg)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, border: '1px solid var(--card-border)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Nova Temporada de Prêmios</h2>
            <input
              autoFocus
              type="text" placeholder="Ex: 2023/24" value={newSeasonName}
              onChange={e => setNewSeasonName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddSeason()}
              style={inputStyle}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button onClick={() => { setAddSeasonModal(false); setNewSeasonName(''); }}
                className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>Cancelar</button>
              <button onClick={handleAddSeason} className="btn-primary" style={{ flex: 1, fontSize: 13 }}>Criar</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Season Confirm */}
      {confirmDelete && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: 'var(--card-bg)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, border: '1px solid var(--card-border)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Excluir temporada?</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              Todos os rankings de <strong>{selectedSeason}</strong> serão apagados permanentemente.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setConfirmDelete(false)} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>Cancelar</button>
              <button onClick={handleDeleteSeason}
                style={{ flex: 1, fontSize: 13, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 0', cursor: 'pointer', fontWeight: 700 }}>
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ranking Editor Modal */}
      {editingCat && (
        <AwardRankingModal
          categoryId={editingCat.categoryId}
          category={editingCat.category}
          season={selectedSeason}
          leagueId={leagueId}
          onClose={() => setEditingCat(null)}
          onChanged={handleCategoryChanged}
        />
      )}

      {importAwardsModal && (
        <ImportModal
          entity="awards"
          existingItems={[]}
          onClose={() => setImportAwardsModal(false)}
          onSuccess={handleCategoryChanged}
        />
      )}

      {toast && <Toast message={toast} onDismiss={() => setToast('')} />}
    </div>
  );
}

// ── League Profile ────────────────────────────────────────────────────────────

function LeagueProfile({ leagueId, initialTab = 'overview', onBack, onViewCoach }) {
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [importType, setImportType] = useState(null); // 'history' | 'weekly'
  const [importDropdownOpen, setImportDropdownOpen] = useState(false);
  const importDropdownRef = useRef(null);

  useEffect(() => {
    if (!importDropdownOpen) return;
    const handler = (e) => { if (importDropdownRef.current && !importDropdownRef.current.contains(e.target)) setImportDropdownOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [importDropdownOpen]);

  const fetchLeague = () => {
    setLoading(true);
    fetch(`/api/leagues/${leagueId}`)
      .then(r => r.json())
      .then(data => { setLeague(data); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchLeague(); }, [leagueId]);

  const refreshHighlightCount = async () => {
    const res = await fetch(`/api/leagues/${leagueId}`);
    const data = await res.json();
    setLeague(prev => prev ? { ...prev, highlight_count: data.highlight_count } : prev);
  };

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (!league) return (
    <div className="empty">
      <div className="empty-icon">⚽</div>
      <h2 className="empty-title">Liga não encontrada</h2>
      <button className="btn-secondary" style={{ marginTop: 16 }} onClick={onBack}>← Voltar</button>
    </div>
  );

  const coaches = league.coaches || [];
  const champions = league.champions || [];
  const teams = league.teams || [];
  const topScorers = league.top_scorers || [];
  const topAssists = league.top_assists || [];

  const tabStyle = (tab) => ({
    padding: '9px 16px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
    borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
    color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
    background: 'transparent', whiteSpace: 'nowrap',
  });

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 0 40px' }}>
      <button className="btn-secondary" style={{ marginBottom: 20, fontSize: 13 }} onClick={onBack}>← Voltar</button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, background: 'var(--card-bg)', backdropFilter: 'blur(12px)', borderRadius: 16, padding: 20, marginBottom: 4, border: '1px solid var(--card-border)' }}>
        <div style={{ width: 80, height: 80, flexShrink: 0 }}>
          {league.image_path
            ? <img src={imgSrc(league.image_path)} alt={league.name} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 10 }} onError={e => (e.target.style.display = 'none')} />
            : <div style={{ width: 80, height: 80, background: 'var(--bg-surface-2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>⚽</div>}
        </div>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>{league.name}</h1>
          <div style={{ display: 'flex', gap: 12, fontSize: 13, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
            {league.country && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Globe />{league.country}</span>}
            {league.season && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Calendar />{league.season}</span>}
            <span><Ic.Shield /> {league.team_count || 0} times</span>
            {(league.highlight_count || 0) > 0 && (
              <span style={{ color: '#a855f7', display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }} onClick={() => setActiveTab('highlights')}>
                🌟 {league.highlight_count} semana{league.highlight_count !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
        {/* Import dropdown */}
        <div ref={importDropdownRef} style={{ position: 'relative', flexShrink: 0 }}>
          <button
            onClick={() => setImportDropdownOpen(o => !o)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 13px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}
          >
            <Ic.Upload /> Importar dados <span style={{ fontSize: 10 }}>▾</span>
          </button>
          {importDropdownOpen && (
            <div style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 6px 24px rgba(0,0,0,0.35)', zIndex: 200, minWidth: 220, overflow: 'hidden' }}>
              <button
                onClick={() => { setImportType('history'); setImportDropdownOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text)', textAlign: 'left' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-surface)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <span>📊</span> Histórico de jogadores
              </button>
              <div style={{ height: 1, background: 'var(--border)', margin: '0 10px' }} />
              <button
                onClick={() => { setImportType('weekly'); setImportDropdownOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text)', textAlign: 'left' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-surface)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <span>🌟</span> Melhores da semana
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', overflowX: 'auto', background: 'var(--card-bg)', backdropFilter: 'blur(12px)', borderTop: '1px solid var(--card-border)', marginBottom: 24 }}>
        <button style={tabStyle('overview')} onClick={() => setActiveTab('overview')}>Visão Geral</button>
        <button style={tabStyle('times')} onClick={() => setActiveTab('times')}>
          Times {teams.length > 0 ? `(${teams.length})` : ''}
        </button>
        <button style={tabStyle('artilheiros')} onClick={() => setActiveTab('artilheiros')}>Artilheiros</button>
        <button style={tabStyle('highlights')} onClick={() => setActiveTab('highlights')}>
          🌟 Melhores da Semana{(league.highlight_count || 0) > 0 ? ` (${league.highlight_count})` : ''}
        </button>
        <button style={tabStyle('premios')} onClick={() => setActiveTab('premios')}>
          🏅 Prêmios{(league.award_seasons?.length || 0) > 0 ? ` (${league.award_seasons.length})` : ''}
        </button>
      </div>

      {/* Tab: Visão Geral */}
      {activeTab === 'overview' && (
        <div>
          {champions.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Campeões</h2>
              {champions.slice(0, 5).map((c, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', background: 'var(--card-bg)', borderRadius: 10, marginBottom: 6, border: '1px solid rgba(217,158,22,0.3)' }}>
                  <span style={{ fontSize: 14 }}>🏆</span>
                  {c.team_image && <img src={imgSrc(c.team_image)} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{c.team_name}</span>
                  {c.season && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{c.season}</span>}
                </div>
              ))}
            </div>
          )}
          {coaches.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Técnicos</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {coaches.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: '10px 14px', cursor: 'pointer', transition: 'border-color 0.2s ease' }}
                    onClick={() => onViewCoach?.(c.id)}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(0,200,83,0.4)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--card-border)')}>
                    {c.image_path
                      ? <img src={imgSrc(c.image_path)} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
                      : <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>📋</div>}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</span>
                      {c.team_name && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          {c.team_image && <img src={imgSrc(c.team_image)} alt="" width={13} height={13} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.team_name}</span>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {c.season && <span>{c.season}</span>}
                      {c.placement && <span>{placementLabel(c.placement)}</span>}
                      {c.champion && <span style={{ background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 7px', fontWeight: 700 }}>🏆</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {champions.length === 0 && coaches.length === 0 && (
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Nenhum dado registrado nesta liga ainda.</p>
          )}
        </div>
      )}

      {/* Tab: Times */}
      {activeTab === 'times' && (
        <div>
          {teams.length === 0
            ? <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Nenhum time registrado nesta liga.</p>
            : teams.map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: '10px 14px', marginBottom: 8 }}>
                {t.team_image
                  ? <img src={imgSrc(t.team_image)} alt="" style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 6, flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
                  : <div style={{ width: 36, height: 36, background: 'var(--bg-surface-2)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>🛡️</div>}
                <span style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{t.team_name}</span>
                <div style={{ display: 'flex', gap: 8, fontSize: 12, color: 'var(--text-secondary)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {t.season && <span>{t.season}</span>}
                  {t.placement && <span>{placementLabel(t.placement)}</span>}
                  {t.champion && <span style={{ background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 7px', fontWeight: 700 }}>🏆</span>}
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* Tab: Artilheiros */}
      {activeTab === 'artilheiros' && (
        <div>
          {topScorers.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>⚽ Artilheiros</h2>
              {topScorers.map((p, i) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: '10px 14px', marginBottom: 8 }}>
                  <span style={{ fontSize: 18, fontWeight: 800, minWidth: 24, textAlign: 'center', color: i === 0 ? '#ffd700' : i === 1 ? '#c0c0c0' : '#cd7f32' }}>{i + 1}º</span>
                  <MiniPlayerPhoto src={p.image_path} alt={p.name} size={36} />
                  <span style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{p.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>⚽ {p.total_goals}</span>
                </div>
              ))}
            </div>
          )}
          {topAssists.length > 0 && (
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>🅰️ Assistências</h2>
              {topAssists.map((p, i) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: '10px 14px', marginBottom: 8 }}>
                  <span style={{ fontSize: 18, fontWeight: 800, minWidth: 24, textAlign: 'center', color: i === 0 ? '#ffd700' : i === 1 ? '#c0c0c0' : '#cd7f32' }}>{i + 1}º</span>
                  <MiniPlayerPhoto src={p.image_path} alt={p.name} size={36} />
                  <span style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{p.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>🅰️ {p.total_assists}</span>
                </div>
              ))}
            </div>
          )}
          {topScorers.length === 0 && topAssists.length === 0 && (
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Nenhum dado de gols/assistências registrado.</p>
          )}
        </div>
      )}

      {/* Tab: Melhores da Semana */}
      {activeTab === 'highlights' && (
        <WeeklyHighlightsTab leagueId={leagueId} onCountChange={refreshHighlightCount} />
      )}

      {/* Tab: Prêmios */}
      {activeTab === 'premios' && (
        <LeagueAwardsTab leagueId={leagueId} />
      )}

      {/* Import modals */}
      {importType === 'history' && (
        <ImportModal
          entity="league_history"
          leagueId={leagueId}
          existingItems={[]}
          onClose={() => setImportType(null)}
          onSuccess={fetchLeague}
        />
      )}
      {importType === 'weekly' && (
        <ImportModal
          entity="league_weekly"
          leagueId={leagueId}
          existingItems={[]}
          onClose={() => setImportType(null)}
          onSuccess={() => { fetchLeague(); refreshHighlightCount(); }}
        />
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [activePage, setActivePage] = useState('dashboard');
  const [teamLeagueFilter, setTeamLeagueFilter] = useState(null);
  const [playerTeamFilter, setPlayerTeamFilter] = useState(null);
  const [coachProfileTarget, setCoachProfileTarget] = useState(null);

  // Leagues state
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(() => localStorage.getItem('fc-view') || 'grid');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds] = useState(new Set());
  const [profileLeagueId, setProfileLeagueId] = useState(null);
  const [profileLeagueTab, setProfileLeagueTab] = useState('overview');
  const [importLeagueModal, setImportLeagueModal] = useState(false);

  const openLeagueProfile = (id, tab = 'overview') => { setProfileLeagueId(id); setProfileLeagueTab(tab); };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fc-theme', theme);
  }, [theme]);

  useEffect(() => { localStorage.setItem('fc-view', view); }, [view]);

  const fetchLeagues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_LEAGUES);
      const data = await res.json();
      setLeagues(Array.isArray(data) ? data : []);
    } catch {
      setLeagues([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeagues(); }, [fetchLeagues]);

  const handleSave = async (formData, id) => {
    const res = await fetch(id ? `${API_LEAGUES}/${id}` : API_LEAGUES, {
      method: id ? 'PUT' : 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Save failed');
    await fetchLeagues();
  };

  const handleDeleteConfirm = async () => {
    const id = deleteTarget.id;
    setDeleteTarget(null);
    setExitingIds(s => new Set([...s, id]));
    try {
      await fetch(`${API_LEAGUES}/${id}`, { method: 'DELETE' });
    } finally {
      setTimeout(() => {
        setLeagues(prev => prev.filter(l => l.id !== id));
        setExitingIds(s => { const n = new Set(s); n.delete(id); return n; });
      }, 340);
    }
  };

  const viewTeamsByLeague = (leagueId) => {
    setTeamLeagueFilter(leagueId);
    setActivePage('teams');
  };

  const viewPlayersByTeam = (teamId) => {
    setPlayerTeamFilter(teamId);
    setActivePage('players');
  };

  const viewCoach = (coachId) => {
    setCoachProfileTarget(coachId);
    setActivePage('coaches');
  };

  const toggleTheme = (e) => {
    addRipple(e);
    setTheme(t => t === 'dark' ? 'light' : 'dark');
  };

  const filtered = leagues.filter(l => l.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <Background />

      <div className="app">
        {/* ── Header ── */}
        <header className="header">
          <div className="header-inner">
            <div className="header-brand">
              <div className="header-logo" aria-hidden="true">⚽</div>
              <span className="header-title">FC Companion</span>
            </div>

            <nav className="nav-tabs" role="navigation" aria-label="Seções">
              <button
                className={`nav-tab${activePage === 'dashboard' ? ' active' : ''}`}
                onClick={() => setActivePage('dashboard')}
                aria-current={activePage === 'dashboard' ? 'page' : undefined}
              >
                <Ic.Dashboard /> Dashboard
              </button>
              <button
                className={`nav-tab${activePage === 'leagues' ? ' active' : ''}`}
                onClick={() => setActivePage('leagues')}
                aria-current={activePage === 'leagues' ? 'page' : undefined}
              >
                <Ic.Trophy /> Ligas
              </button>
              <button
                className={`nav-tab${activePage === 'teams' ? ' active' : ''}`}
                onClick={() => setActivePage('teams')}
                aria-current={activePage === 'teams' ? 'page' : undefined}
              >
                <Ic.Shield /> Times
              </button>
              <button
                className={`nav-tab${activePage === 'players' ? ' active' : ''}`}
                onClick={() => setActivePage('players')}
                aria-current={activePage === 'players' ? 'page' : undefined}
              >
                <Ic.Person /> Jogadores
              </button>
              <button
                className={`nav-tab${activePage === 'coaches' ? ' active' : ''}`}
                onClick={() => setActivePage('coaches')}
                aria-current={activePage === 'coaches' ? 'page' : undefined}
              >
                <Ic.Clipboard /> Técnicos
              </button>
            </nav>

            <div className="flex-1" />

            <button
              className="btn-icon"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? <Ic.Sun /> : <Ic.Moon />}
            </button>
          </div>
        </header>

        {/* ── Main ── */}
        <main className="main">
          {/* ── Dashboard Page ── */}
          {activePage === 'dashboard' && (
            <DashboardPage
              onNavigate={(page, leagueId) => {
                setActivePage(page);
                if (page === 'leagues' && leagueId) openLeagueProfile(leagueId, 'highlights');
                if (page === 'teams') setTeamLeagueFilter(null);
                if (page === 'players') setPlayerTeamFilter(null);
              }}
            />
          )}

          {/* ── Leagues Page ── */}
          {activePage === 'leagues' && profileLeagueId && (
            <LeagueProfile leagueId={profileLeagueId} initialTab={profileLeagueTab} onBack={() => { setProfileLeagueId(null); setProfileLeagueTab('overview'); }} onViewCoach={viewCoach} />
          )}
          {activePage === 'leagues' && !profileLeagueId && (
            <>
              <div className="page-toolbar">
                <div className="toolbar-left">
                  <span className="page-section-title"><Ic.Trophy /> Ligas</span>
                  <span className="header-badge" aria-label={`${leagues.length} ligas`}>{leagues.length}</span>
                </div>
                <div className="toolbar-right">
                  <div className="search-wrap">
                    <span className="search-icon" aria-hidden="true"><Ic.Search /></span>
                    <input
                      className="search-input"
                      type="search"
                      placeholder="Buscar liga…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      aria-label="Buscar liga"
                    />
                  </div>
                  <button
                    className={`btn-icon${view === 'grid' ? ' active' : ''}`}
                    onClick={() => setView('grid')}
                    title="Visualização em grade"
                    aria-pressed={view === 'grid'}
                  >
                    <Ic.Grid />
                  </button>
                  <button
                    className={`btn-icon${view === 'list' ? ' active' : ''}`}
                    onClick={() => setView('list')}
                    title="Visualização em lista"
                    aria-pressed={view === 'list'}
                  >
                    <Ic.List />
                  </button>
                  <button className="btn-secondary" onClick={() => setImportLeagueModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Ic.Upload /> Importar JSON
                  </button>
                  <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
                    <Ic.Plus /> Nova Liga
                  </button>
                </div>
              </div>

              {loading ? (
                view === 'grid' ? (
                  <div className="grid">
                    {Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
                  </div>
                ) : (
                  <div className="spinner-wrap"><div className="spinner" /></div>
                )
              ) : filtered.length === 0 ? (
                <div className="empty">
                  {search ? (
                    <>
                      <div className="empty-icon">🔍</div>
                      <h2 className="empty-title">Nenhuma liga encontrada</h2>
                      <p className="empty-desc">Nenhuma liga corresponde a &ldquo;{search}&rdquo;. Tente outro termo.</p>
                    </>
                  ) : (
                    <>
                      <div className="empty-icon">⚽</div>
                      <h2 className="empty-title">Nenhuma liga cadastrada</h2>
                      <p className="empty-desc">Comece adicionando a primeira liga de futebol à sua coleção.</p>
                      <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
                        <Ic.Plus /> Adicionar Liga
                      </button>
                    </>
                  )}
                </div>
              ) : view === 'grid' ? (
                <div className="grid">
                  {filtered.map((league, i) => (
                    <LeagueCard
                      key={league.id}
                      league={league}
                      index={i}
                      exiting={exitingIds.has(league.id)}
                      onEdit={l => setModal({ league: l })}
                      onDelete={setDeleteTarget}
                      onViewTeams={viewTeamsByLeague}
                      onProfile={id => openLeagueProfile(id)}
                      onHighlights={id => openLeagueProfile(id, 'highlights')}
                    />
                  ))}
                </div>
              ) : (
                <div className="list-wrap">
                  <table className="list-table">
                    <thead>
                      <tr>
                        <th aria-label="Foto" />
                        <th>Liga</th>
                        <th>País</th>
                        <th>Temporada</th>
                        <th>Último Campeão</th>
                        <th>Times</th>
                        <th style={{ textAlign: 'right' }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((league, i) => (
                        <LeagueRow
                          key={league.id}
                          league={league}
                          index={i}
                          exiting={exitingIds.has(league.id)}
                          onEdit={l => setModal({ league: l })}
                          onDelete={setDeleteTarget}
                          onViewTeams={viewTeamsByLeague}
                          onProfile={id => openLeagueProfile(id)}
                          onHighlights={id => openLeagueProfile(id, 'highlights')}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* ── Teams Page ── */}
          {activePage === 'teams' && (
            <TeamsPage
              leagues={leagues}
              leagueFilter={teamLeagueFilter}
              onLeagueFilterChange={setTeamLeagueFilter}
              onViewPlayers={viewPlayersByTeam}
              onViewCoach={viewCoach}
            />
          )}

          {/* ── Players Page ── */}
          {activePage === 'players' && (
            <PlayersPage
              teamFilter={playerTeamFilter}
              onTeamFilterChange={setPlayerTeamFilter}
            />
          )}

          {/* ── Coaches Page ── */}
          {activePage === 'coaches' && (
            <CoachesPage
              profileTarget={coachProfileTarget}
              onClearTarget={() => setCoachProfileTarget(null)}
            />
          )}
        </main>
      </div>

      {/* ── League Modals ── */}
      {modal !== null && activePage === 'leagues' && (
        <LeagueModal
          league={modal.league}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {deleteTarget && activePage === 'leagues' && (
        <DeleteModal
          item={deleteTarget}
          itemLabel="Liga"
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
      {importLeagueModal && (
        <ImportModal
          entity="leagues"
          existingItems={leagues}
          onClose={() => setImportLeagueModal(false)}
          onSuccess={fetchLeagues}
        />
      )}
    </>
  );
}
