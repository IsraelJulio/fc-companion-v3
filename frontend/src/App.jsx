import { useState, useEffect, useCallback, useRef } from 'react';
import CoachesPage from './CoachesPage.jsx';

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

function CardImage({ src, alt, className }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="card-img-placeholder">⚽</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className={className} onError={() => setErr(true)} />;
}

function TeamCrest({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="crest-placeholder">🛡️</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="crest-img" onError={() => setErr(true)} />;
}

function ListThumb({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="list-thumb-placeholder">⚽</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="list-thumb" onError={() => setErr(true)} />;
}

function TeamListThumb({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="list-thumb-placeholder" style={{ borderRadius: 8 }}>🛡️</div>;
  return (
    <img
      src={`${UPLOADS}${src}`}
      alt={alt}
      className="list-thumb"
      style={{ borderRadius: 8, objectFit: 'contain', background: 'var(--bg-surface-2)' }}
      onError={() => setErr(true)}
    />
  );
}

function PlayerPhoto({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="player-card-photo-placeholder">👤</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="player-card-photo" onError={() => setErr(true)} />;
}

function PlayerListThumb({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="player-list-placeholder">👤</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="player-list-thumb" onError={() => setErr(true)} />;
}

function HighlightPhoto({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="highlight-photo-placeholder">👤</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="highlight-photo" onError={() => setErr(true)} />;
}

function TeamBadge({ name, image }) {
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
        ? <img src={`${UPLOADS}${image}`} alt="" width={14} height={14} className="badge-logo" onError={e => (e.target.style.display = 'none')} />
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
        ? <img src={`${UPLOADS}${image}`} alt="" width={13} height={13} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
        : null}
      {name}{season ? ` (${season})` : ''}
    </span>
  );
}

function LeagueCard({ league, index, exiting, onEdit, onDelete, onViewTeams, onProfile }) {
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
        </div>
      </div>
    </article>
  );
}

function LeagueRow({ league, index, exiting, onEdit, onDelete, onViewTeams, onProfile }) {
  return (
    <tr
      style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease', cursor: onProfile ? 'pointer' : undefined }}
      onClick={() => onProfile?.(league.id)}
    >
      <td className="list-thumb-cell">
        <ListThumb src={league.image_path} alt={league.name} />
      </td>
      <td><span className="list-name">{league.name}</span></td>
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
  const [preview, setPreview] = useState(league?.image_path ? `${UPLOADS}${league.image_path}` : null);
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
              ? <img src={`${UPLOADS}${selected.image_path}`} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} />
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
                ? <img src={`${UPLOADS}${l.image_path}`} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} />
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
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = value != null ? teams.find(t => t.id === value) : null;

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
              ? <img src={`${UPLOADS}${selected.image_path}`} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} style={{ borderRadius: 3, objectFit: 'contain' }} />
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
          {teams.map(t => (
            <div
              key={t.id}
              className={`league-select-option${value === t.id ? ' selected' : ''}`}
              role="option"
              aria-selected={value === t.id}
              onClick={() => { onChange(t.id); setOpen(false); }}
            >
              {t.image_path
                ? <img src={`${UPLOADS}${t.image_path}`} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} style={{ borderRadius: 3, objectFit: 'contain' }} />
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
            ? <img src={`${UPLOADS}${entry.league_image}`} alt="" width={16} height={16} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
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
                    ? <img src={`${UPLOADS}${h.league_image}`} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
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
  const [preview, setPreview] = useState(team?.image_path ? `${UPLOADS}${team.image_path}` : null);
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
        <div className="player-photo-name">{player.name}</div>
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
  return (
    <tr style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease', cursor: 'pointer' }}
        onClick={() => onProfile(player)}>
      <td className="list-thumb-cell">
        <PlayerListThumb src={player.image_path} alt={player.name} />
      </td>
      <td>
        <span className="list-name">{player.name}</span>
        {isChampion && <span style={{ marginLeft: 6 }} title="Campeão">🏆</span>}
      </td>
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
              ? <img src={`${UPLOADS}${entry.league_image}`} alt="" width={16} height={16} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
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
                    ? <img src={`${UPLOADS}${h.league_image}`} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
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

function PlayerModal({ player, teams, leagues, onClose, onSave, onHistoryChange }) {
  const [activeTab, setActiveTab] = useState('dados');
  const [form, setForm] = useState({
    name: player?.name ?? '',
    team_id: player?.team_id ?? null,
    image: null,
  });
  const [displayTotals, setDisplayTotals] = useState({ goals: player?.goals ?? 0, assists: player?.assists ?? 0 });
  const displayGoals = useCountUp(displayTotals.goals);
  const displayAssists = useCountUp(displayTotals.assists);
  const [preview, setPreview] = useState(player?.image_path ? `${UPLOADS}${player.image_path}` : null);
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-surface-2)', borderRadius: 8, padding: '9px 12px', marginBottom: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span style={{ fontSize: 16 }}>⚽</span>
              Gols e assistências são calculados automaticamente a partir do histórico de ligas.
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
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

function HighlightCard({ medal, label, player, stat }) {
  return (
    <div className="highlight-card">
      <div className="highlight-medal">{medal}</div>
      <HighlightPhoto src={player.image_path} alt={player.name} />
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
      />
      <HighlightCard
        medal="🎯"
        label="Garçom"
        player={topAssist}
        stat={`${topAssistCount} assistência${topAssistCount !== 1 ? 's' : ''}`}
      />
      <HighlightCard
        medal="⭐"
        label="Mais Completo"
        player={topComplete}
        stat={`${topCompleteCount} contribuições`}
      />
      {topChampion && (
        <HighlightCard
          medal="🏆"
          label="Mais Campeão"
          player={topChampion}
          stat={`${topChampion.titleCount} título${topChampion.titleCount !== 1 ? 's' : ''}`}
        />
      )}
    </div>
  );
}

// ── Player Profile ────────────────────────────────────────────────────────────

function BigPlayerPhoto({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>👤</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border)' }} onError={() => setErr(true)} />;
}

function PlayerProfile({ player, onBack }) {
  const history = player.history || [];
  const totalGoals = player.goals;
  const totalAssists = player.assists;
  const totalTitles = history.filter(h => h.champion).length;
  const leagueCount = history.length;

  const placementIcon = (p) => {
    if (!p) return null;
    if (p === 1) return '🥇';
    if (p === 2) return '🥈';
    if (p === 3) return '🥉';
    return `${p}º`;
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '0 0 40px' }}>
      <button className="btn-secondary" style={{ marginBottom: 24, fontSize: 13 }} onClick={onBack}>
        ← Voltar
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, background: 'var(--bg-surface)', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid var(--border)' }}>
        <BigPlayerPhoto src={player.image_path} alt={player.name} />
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>{player.name}</h1>
          <div style={{ marginBottom: 12 }}>
            <TeamBadge name={player.team_name} image={player.team_image} />
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {[
              { label: 'Gols', value: totalGoals, icon: '⚽' },
              { label: 'Assist.', value: totalAssists, icon: '🅰️' },
              { label: 'Títulos', value: totalTitles, icon: '🏆' },
              { label: 'Ligas', value: leagueCount, icon: '🏟️' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center', background: 'var(--bg-surface-2)', borderRadius: 10, padding: '8px 16px', minWidth: 60 }}>
                <div style={{ fontSize: 18 }}>{s.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{s.label}</div>
              </div>
            ))}
          </div>
          {history.some(h => h.goals > 0 || h.assists > 0) && (
            <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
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
      </div>

      {history.length > 0 && (
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Histórico de Ligas</h2>
          <div style={{ position: 'relative', paddingLeft: 24 }}>
            <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 2, background: 'var(--border)' }} />
            {history.map((h) => (
              <div key={h.id} style={{ position: 'relative', marginBottom: 16 }}>
                <div style={{ position: 'absolute', left: -20, top: 14, width: 10, height: 10, borderRadius: '50%', background: h.champion ? '#ffd700' : 'var(--accent)', border: '2px solid var(--bg-surface)' }} />
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                    {h.league_image
                      ? <img src={`${UPLOADS}${h.league_image}`} alt="" width={24} height={24} style={{ borderRadius: 4, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
                      : null}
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

      {history.length === 0 && (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: 40 }}>Nenhum histórico de ligas registrado.</p>
      )}
    </div>
  );
}

// ── Players Page ──────────────────────────────────────────────────────────────

function PlayersPage({ teamFilter, onTeamFilterChange }) {
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(() => localStorage.getItem('fc-players-view') || 'grid');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds] = useState(new Set());
  const [profilePlayer, setProfilePlayer] = useState(null);

  useEffect(() => { localStorage.setItem('fc-players-view', view); }, [view]);

  const fetchPlayers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_PLAYERS);
      const data = await res.json();
      setPlayers(Array.isArray(data) ? data : []);
    } catch {
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTeams = useCallback(async () => {
    try {
      const res = await fetch(API_TEAMS);
      const data = await res.json();
      setTeams(Array.isArray(data) ? data : []);
    } catch {
      setTeams([]);
    }
  }, []);

  const fetchLeagues = useCallback(async () => {
    try {
      const res = await fetch(API_LEAGUES);
      const data = await res.json();
      setLeagues(Array.isArray(data) ? data : []);
    } catch {
      setLeagues([]);
    }
  }, []);

  useEffect(() => {
    fetchPlayers();
    fetchTeams();
    fetchLeagues();
  }, [fetchPlayers, fetchTeams, fetchLeagues]);

  const handleSave = async (formData, id) => {
    const res = await fetch(id ? `${API_PLAYERS}/${id}` : API_PLAYERS, {
      method: id ? 'PUT' : 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Save failed');
    await fetchPlayers();
  };

  const handleDeleteConfirm = async () => {
    const id = deleteTarget.id;
    setDeleteTarget(null);
    setExitingIds(s => new Set([...s, id]));
    try {
      await fetch(`${API_PLAYERS}/${id}`, { method: 'DELETE' });
    } finally {
      setTimeout(() => {
        setPlayers(prev => prev.filter(p => p.id !== id));
        setExitingIds(s => { const n = new Set(s); n.delete(id); return n; });
      }, 340);
    }
  };

  let filtered = players;
  if (teamFilter === 0) {
    filtered = filtered.filter(p => !p.team_id);
  } else if (teamFilter != null) {
    filtered = filtered.filter(p => p.team_id === teamFilter);
  }
  if (search) {
    filtered = filtered.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  }

  const sorted = [...filtered];
  if (sortBy === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
  else if (sortBy === 'goals') sorted.sort((a, b) => b.goals - a.goals);
  else if (sortBy === 'assists') sorted.sort((a, b) => b.assists - a.assists);

  const emptyContent = () => {
    if (search) {
      return (
        <div className="empty">
          <div className="empty-icon">🔍</div>
          <h2 className="empty-title">Nenhum jogador encontrado</h2>
          <p className="empty-desc">Nenhum jogador corresponde a &ldquo;{search}&rdquo;. Tente outro termo.</p>
        </div>
      );
    }
    if (teamFilter != null) {
      const tmName = teamFilter === 0 ? 'sem time' : (teams.find(t => t.id === teamFilter)?.name ?? 'este time');
      return (
        <div className="empty">
          <div className="empty-icon">👤</div>
          <h2 className="empty-title">Nenhum jogador aqui</h2>
          <p className="empty-desc">
            Não há jogadores cadastrados {teamFilter === 0 ? 'sem time' : `no time ${tmName}`}.
          </p>
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Adicionar Jogador
          </button>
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
          <span className="header-badge" aria-label={`${players.length} jogadores`}>{players.length}</span>
        </div>
        <div className="toolbar-right">
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true"><Ic.Search /></span>
            <input
              className="search-input"
              type="search"
              placeholder="Buscar jogador…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Buscar jogador"
            />
          </div>
          <select
            className="filter-select"
            value={teamFilter == null ? '' : teamFilter === 0 ? '0' : String(teamFilter)}
            onChange={e => {
              const v = e.target.value;
              onTeamFilterChange(v === '' ? null : v === '0' ? 0 : parseInt(v));
            }}
            aria-label="Filtrar por time"
          >
            <option value="">Todos os times</option>
            <option value="0">Sem time</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select
            className="filter-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            aria-label="Ordenar jogadores"
          >
            <option value="recent">Mais recente</option>
            <option value="name">Nome</option>
            <option value="goals">Mais gols</option>
            <option value="assists">Mais assistências</option>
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
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Novo Jogador
          </button>
        </div>
      </div>

      {loading ? (
        view === 'grid' ? (
          <div className="grid grid--players">
            {Array.from({ length: 8 }, (_, i) => <SkeletonPlayerCard key={i} />)}
          </div>
        ) : (
          <div className="spinner-wrap"><div className="spinner" /></div>
        )
      ) : sorted.length === 0 ? (
        emptyContent()
      ) : view === 'grid' ? (
        <div className="grid grid--players">
          {sorted.map((player, i) => (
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
                <th>Gols</th>
                <th>Assistências</th>
                <th>Ligas</th>
                <th>Time</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((player, i) => (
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
            ? <img src={`${UPLOADS}${team.image_path}`} alt={team.name} style={{ width: 100, height: 100, objectFit: 'contain', borderRadius: 12 }} onError={e => (e.target.style.display = 'none')} />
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
                {l.league_image && <img src={`${UPLOADS}${l.league_image}`} alt="" width={13} height={13} className="badge-logo" onError={e => (e.target.style.display = 'none')} />}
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
                  ? <img src={`${UPLOADS}${c.image_path}`} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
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
    </>
  );
}

// ── League Profile ────────────────────────────────────────────────────────────

function LeagueProfile({ leagueId, onBack, onViewCoach }) {
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/leagues/${leagueId}`)
      .then(r => r.json())
      .then(data => { setLeague(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [leagueId]);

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

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 0 40px' }}>
      <button className="btn-secondary" style={{ marginBottom: 24, fontSize: 13 }} onClick={onBack}>← Voltar</button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, background: 'var(--card-bg)', backdropFilter: 'blur(12px)', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid var(--card-border)' }}>
        <div style={{ width: 90, height: 90, flexShrink: 0 }}>
          {league.image_path
            ? <img src={`${UPLOADS}${league.image_path}`} alt={league.name} style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 12 }} onError={e => (e.target.style.display = 'none')} />
            : <div style={{ width: 90, height: 90, background: 'var(--bg-surface-2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44 }}>⚽</div>}
        </div>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>{league.name}</h1>
          <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12, flexWrap: 'wrap' }}>
            {league.country && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Globe />{league.country}</span>}
            {league.season && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Calendar />{league.season}</span>}
            <span><Ic.Shield /> {league.team_count || 0} times</span>
          </div>
        </div>
      </div>

      {champions.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Campeões</h2>
          {champions.slice(0, 5).map((c, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', background: 'var(--card-bg)', borderRadius: 10, marginBottom: 6, border: '1px solid rgba(217,158,22,0.3)' }}>
              <span style={{ fontSize: 14 }}>🏆</span>
              {c.team_image && <img src={`${UPLOADS}${c.team_image}`} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
              <span style={{ fontWeight: 600, fontSize: 13 }}>{c.team_name}</span>
              {c.season && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{c.season}</span>}
            </div>
          ))}
        </div>
      )}

      {coaches.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Técnicos</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {coaches.map((c, i) => (
              <div
                key={i}
                style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: '10px 14px', cursor: 'pointer', transition: 'border-color 0.2s ease' }}
                onClick={() => onViewCoach?.(c.id)}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(0,200,83,0.4)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--card-border)')}
              >
                {c.image_path
                  ? <img src={`${UPLOADS}${c.image_path}`} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }} onError={e => (e.target.style.display = 'none')} />
                  : <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>📋</div>}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</span>
                  {c.team_name && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      {c.team_image && <img src={`${UPLOADS}${c.team_image}`} alt="" width={13} height={13} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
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

      {coaches.length === 0 && (
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Nenhum técnico registrado nesta liga.</p>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [activePage, setActivePage] = useState('leagues');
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
          {/* ── Leagues Page ── */}
          {activePage === 'leagues' && profileLeagueId && (
            <LeagueProfile leagueId={profileLeagueId} onBack={() => setProfileLeagueId(null)} onViewCoach={viewCoach} />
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
                      onProfile={setProfileLeagueId}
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
                          onProfile={setProfileLeagueId}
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
    </>
  );
}
