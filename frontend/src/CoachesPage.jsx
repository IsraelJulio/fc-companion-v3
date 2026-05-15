import { useState, useEffect, useCallback, useRef } from 'react';

const UPLOADS = '/uploads/';
const API_COACHES = '/api/coaches';
const API_TEAMS = '/api/teams';
const API_LEAGUES = '/api/leagues';

// ── Icons ─────────────────────────────────────────────────────────────────────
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
  Trophy: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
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
  Clipboard: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <line x1="9" y1="12" x2="15" y2="12" /><line x1="9" y1="16" x2="13" y2="16" />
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
};

// ── Helpers ───────────────────────────────────────────────────────────────────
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

function placementIcon(p) {
  if (!p) return null;
  if (p === 1) return '🥇';
  if (p === 2) return '🥈';
  if (p === 3) return '🥉';
  return `${p}º`;
}

// ── Image Components ──────────────────────────────────────────────────────────
function CoachPhoto({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="coach-card-photo-placeholder">📋</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="coach-card-photo" onError={() => setErr(true)} />;
}

function CoachListThumb({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="coach-list-placeholder">📋</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="coach-list-thumb" onError={() => setErr(true)} />;
}

function BigCoachPhoto({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return (
    <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52 }}>📋</div>
  );
  return <img src={`${UPLOADS}${src}`} alt={alt} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top center', border: '3px solid var(--border, var(--card-border))' }} onError={() => setErr(true)} />;
}

function HighlightCoachPhoto({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className="highlight-photo-placeholder">📋</div>;
  return <img src={`${UPLOADS}${src}`} alt={alt} className="highlight-photo" onError={() => setErr(true)} />;
}

// ── Team Badge ────────────────────────────────────────────────────────────────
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

// ── Dropdowns ─────────────────────────────────────────────────────────────────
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
      <button type="button" className="league-select-trigger" onClick={() => setOpen(o => !o)} aria-haspopup="listbox" aria-expanded={open}>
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
          <div className={`league-select-option${value == null ? ' selected' : ''}`} role="option" aria-selected={value == null} onClick={() => { onChange(null); setOpen(false); }}>
            <span className="league-no-logo" /><span>{placeholder}</span>
          </div>
          {leagues.map(l => (
            <div key={l.id} className={`league-select-option${value === l.id ? ' selected' : ''}`} role="option" aria-selected={value === l.id} onClick={() => { onChange(l.id); setOpen(false); }}>
              {l.image_path ? <img src={`${UPLOADS}${l.image_path}`} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} /> : <span className="league-no-logo" />}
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
      <button type="button" className="league-select-trigger" onClick={() => setOpen(o => !o)} aria-haspopup="listbox" aria-expanded={open}>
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
          <div className={`league-select-option${value == null ? ' selected' : ''}`} role="option" aria-selected={value == null} onClick={() => { onChange(null); setOpen(false); }}>
            <span className="league-no-logo" /><span>{placeholder}</span>
          </div>
          {filtered.length === 0 && (
            <div style={{ padding: '8px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
              Nenhum time encontrado
            </div>
          )}
          {filtered.map(t => (
            <div key={t.id} className={`league-select-option${value === t.id ? ' selected' : ''}`} role="option" aria-selected={value === t.id} onClick={() => { onChange(t.id); setOpen(false); }}>
              {t.image_path ? <img src={`${UPLOADS}${t.image_path}`} width={16} height={16} className="ls-logo" alt="" onError={e => (e.target.style.display = 'none')} style={{ borderRadius: 3, objectFit: 'contain' }} /> : <span className="league-no-logo" />}
              <span>{t.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
function SkeletonCoachCard() {
  return (
    <div className="skel-coach-card">
      <div className="skeleton skel-coach-img" />
      <div className="skel-coach-body">
        <div className="skeleton skel-line" style={{ width: '65%', height: 14 }} />
      </div>
    </div>
  );
}

// ── Delete Modal ──────────────────────────────────────────────────────────────
function DeleteModal({ item, itemLabel, onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
        <div className="modal-body" style={{ padding: '36px 28px 28px', textAlign: 'center' }}>
          <div className="del-icon-wrap"><Ic.Warning /></div>
          <h2 className="del-title" id="del-title">Excluir {itemLabel}</h2>
          <p className="del-desc">
            Tem certeza que deseja excluir <span className="del-name">{item.name}</span>? Esta ação não pode ser desfeita.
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

// ── Coach Card (grid) ─────────────────────────────────────────────────────────
function CoachCard({ coach, index, exiting, onEdit, onDelete, onProfile }) {
  const titleCount = coach.title_count || 0;
  const leagueCount = coach.league_count || 0;
  return (
    <article
      className={`card coach-card${exiting ? ' exiting' : ''}`}
      style={{ '--delay': `${index * 55}ms`, cursor: 'pointer' }}
      onClick={() => onProfile(coach)}
    >
      <div className="coach-card-photo-wrapper">
        <CoachPhoto src={coach.image_path} alt={coach.name} />
        <div className="coach-photo-gradient" />
        <div className="card-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar técnico" onClick={() => onEdit(coach)}><Ic.Edit /></button>
          <button className="card-action-btn del" title="Excluir técnico" onClick={() => onDelete(coach)}><Ic.Trash /></button>
        </div>
        {titleCount > 0 && (
          <div style={{ position: 'absolute', top: 8, left: 8, fontSize: 18, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.6))' }} title="Campeão">🏆</div>
        )}
        <div className="coach-photo-name">{coach.name}</div>
        <div className="coach-meta-row">
          {coach.country && <span>{coach.country}</span>}
          {coach.country && coach.born_year && <span>·</span>}
          {coach.born_year && <span>{coach.born_year}</span>}
        </div>
        <div className="coach-stats-row">
          <span className="coach-stat-badge">🏆 {titleCount}</span>
          <span className="coach-stat-badge">📋 {leagueCount}</span>
        </div>
      </div>
      <div className="coach-card-body">
        <TeamBadge name={coach.team_name} image={coach.team_image} />
      </div>
    </article>
  );
}

// ── Coach Row (list) ──────────────────────────────────────────────────────────
function CoachRow({ coach, index, exiting, onEdit, onDelete, onProfile }) {
  const titleCount = coach.title_count || 0;
  return (
    <tr
      style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease', cursor: 'pointer' }}
      onClick={() => onProfile(coach)}
    >
      <td className="list-thumb-cell"><CoachListThumb src={coach.image_path} alt={coach.name} /></td>
      <td>
        <span className="list-name">{coach.name}</span>
        {titleCount > 0 && <span style={{ marginLeft: 6 }} title="Campeão">🏆</span>}
      </td>
      <td><span className="list-muted">{coach.country || '—'}</span></td>
      <td><span className="list-muted">{coach.born_year || '—'}</span></td>
      <td><span className="list-muted">{titleCount}</span></td>
      <td><span className="list-muted">{coach.league_count || 0}</span></td>
      <td><TeamBadge name={coach.team_name} image={coach.team_image} /></td>
      <td>
        <div className="list-actions" onClick={e => e.stopPropagation()}>
          <button className="card-action-btn edit" title="Editar" onClick={() => onEdit(coach)}><Ic.Edit /></button>
          <button className="card-action-btn del" title="Excluir" onClick={() => onDelete(coach)}><Ic.Trash /></button>
        </div>
      </td>
    </tr>
  );
}

// ── Coach History Form ────────────────────────────────────────────────────────
function CoachHistoryForm({ coachId, leagues, teams, usedKeys, entry, onSave, onCancel }) {
  const available = entry ? leagues : leagues.filter(l => !usedKeys.some(k => k.leagueId === l.id));
  const [form, setForm] = useState({
    league_id: entry?.league_id ?? null,
    team_id: entry?.team_id ?? null,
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
    setSaving(true); setError(''); setWarning('');
    try {
      const body = {
        team_id: form.team_id,
        season: form.season.trim() || null,
        placement: form.placement !== '' ? parseInt(form.placement) : null,
        champion: form.champion,
      };
      let res;
      if (entry) {
        res = await fetch(`/api/coaches/${coachId}/history/${entry.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
      } else {
        body.league_id = form.league_id;
        res = await fetch(`/api/coaches/${coachId}/history`, {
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
      <div className="form-group" style={{ marginBottom: 10 }}>
        <label className="form-label">Liga</label>
        {entry ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-surface-3, var(--bg-surface-2))', borderRadius: 8, fontSize: 13 }}>
            {entry.league_image && <img src={`${UPLOADS}${entry.league_image}`} alt="" width={16} height={16} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
            <span>{entry.league_name}</span>
          </div>
        ) : (
          <LeagueSelectDropdown leagues={available} value={form.league_id} onChange={id => setForm(f => ({ ...f, league_id: id }))} />
        )}
      </div>
      <div className="form-group" style={{ marginBottom: 10 }}>
        <label className="form-label">Time que comandou</label>
        <TeamSelectDropdown teams={teams} value={form.team_id} onChange={id => setForm(f => ({ ...f, team_id: id }))} placeholder="Sem time registrado" />
      </div>
      <div className="form-row" style={{ marginBottom: 10 }}>
        <div className="form-group">
          <label className="form-label" htmlFor="clh-season">Temporada</label>
          <input id="clh-season" className="form-input" value={form.season} onChange={set('season')} placeholder="Ex: 2023/24" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="clh-placement">Colocação</label>
          <input id="clh-placement" className="form-input" type="number" min="1" value={form.placement} onChange={set('placement')} placeholder="Ex: 1" />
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
        <button type="button" className="btn-secondary" onClick={onCancel} style={{ fontSize: 12, padding: '6px 14px' }}>Cancelar</button>
      </div>
    </form>
  );
}

// ── Coach History Tab ─────────────────────────────────────────────────────────
function CoachHistoryTab({ coach, leagues, teams, onChanged }) {
  const [history, setHistory] = useState(coach?.history || []);
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/coaches/${coach.id}/history`);
    const data = await res.json();
    setHistory(Array.isArray(data) ? data : []);
    onChanged();
  }, [coach.id, onChanged]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleDelete = async (historyId) => {
    await fetch(`/api/coaches/${coach.id}/history/${historyId}`, { method: 'DELETE' });
    await refresh();
  };

  const usedKeys = history.map(h => ({ leagueId: h.league_id, season: h.season }));

  return (
    <div>
      {history.length === 0 && !showForm && (
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>Nenhuma liga no histórico ainda.</p>
      )}
      {history.map(h => (
        <div key={h.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, background: 'var(--bg-surface-2)', borderRadius: 10, padding: '10px 12px', marginBottom: 8 }}>
          {editEntry?.id === h.id ? (
            <CoachHistoryForm coachId={coach.id} leagues={leagues} teams={teams} usedKeys={usedKeys} entry={h} onSave={async () => { setEditEntry(null); await refresh(); }} onCancel={() => setEditEntry(null)} />
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {h.league_image
                    ? <img src={`${UPLOADS}${h.league_image}`} alt="" width={20} height={20} style={{ borderRadius: 3, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
                    : <span style={{ width: 20, height: 20, background: 'var(--bg-surface-1)', borderRadius: 3, display: 'inline-block' }} />}
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{h.league_name}</span>
                  {h.season && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{h.season}</span>}
                  {h.champion && <span style={{ fontSize: 11, background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 7px', fontWeight: 700 }}>🏆 Campeão</span>}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="card-action-btn edit" title="Editar" onClick={() => { setShowForm(false); setEditEntry(h); }}><Ic.Edit /></button>
                  <button className="card-action-btn del" title="Remover" onClick={() => handleDelete(h.id)}><Ic.Trash /></button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-secondary)', paddingLeft: 28, flexWrap: 'wrap' }}>
                {h.placement && <span>{placementLabel(h.placement)}</span>}
                {h.team_name && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {h.team_image && <img src={`${UPLOADS}${h.team_image}`} alt="" width={14} height={14} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
                    🛡️ {h.team_name}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      ))}
      {showForm && !editEntry && (
        <CoachHistoryForm coachId={coach.id} leagues={leagues} teams={teams} usedKeys={usedKeys} entry={null} onSave={async () => { setShowForm(false); await refresh(); }} onCancel={() => setShowForm(false)} />
      )}
      {!showForm && !editEntry && (
        <button className="btn-secondary" style={{ fontSize: 12, marginTop: 4 }} onClick={() => setShowForm(true)}>
          <Ic.Plus /> Adicionar Liga
        </button>
      )}
    </div>
  );
}

// ── Coach Modal ───────────────────────────────────────────────────────────────
function CoachModal({ coach, teams, leagues, onClose, onSave, onHistoryChange }) {
  const [activeTab, setActiveTab] = useState('dados');
  const [form, setForm] = useState({
    name: coach?.name ?? '',
    country: coach?.country ?? '',
    born_year: coach?.born_year ?? '',
    team_id: coach?.team_id ?? null,
    image: null,
  });
  const [preview, setPreview] = useState(coach?.image_path ? `${UPLOADS}${coach.image_path}` : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm(f => ({ ...f, image: file }));
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('O nome do técnico é obrigatório.'); return; }
    setSaving(true); setError('');
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('country', form.country.trim());
    fd.append('born_year', form.born_year);
    fd.append('team_id', form.team_id ?? '');
    if (form.image) fd.append('image', form.image);
    try {
      await onSave(fd, coach?.id);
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
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="coach-modal-title" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h2 className="modal-title" id="coach-modal-title">{coach ? 'Editar Técnico' : 'Novo Técnico'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fechar"><Ic.X /></button>
        </div>

        {coach && (
          <div style={{ display: 'flex', borderBottom: '1px solid var(--card-border)', padding: '0 20px' }}>
            <button style={tabStyle('dados')} onClick={() => setActiveTab('dados')}>Dados</button>
            <button style={tabStyle('historico')} onClick={() => setActiveTab('historico')}>Histórico de Ligas</button>
          </div>
        )}

        {activeTab === 'dados' && (
          <form className="modal-body" onSubmit={handleSubmit} style={{ overflowY: 'auto' }}>
            <div className="img-upload img-upload--coach">
              <input type="file" accept="image/*" onChange={handleFile} aria-label="Foto do técnico" />
              {preview ? (
                <>
                  <img src={preview} className="img-preview" alt="Pré-visualização" style={{ objectFit: 'cover', objectPosition: 'top center' }} />
                  <div className="img-preview-overlay"><Ic.Camera /> Trocar foto</div>
                </>
              ) : (
                <div className="img-upload-placeholder">
                  <span className="up-icon"><Ic.Camera /></span>
                  <span className="up-label">Foto do técnico</span>
                  <span className="up-hint">PNG, JPG, WebP — máx. 5 MB</span>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="co-name">Nome do Técnico *</label>
              <input id="co-name" className="form-input" value={form.name} onChange={set('name')} placeholder="Ex: Pep Guardiola" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="co-country">País de origem</label>
                <input id="co-country" className="form-input" value={form.country} onChange={set('country')} placeholder="Ex: Espanha" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="co-born">Ano de nascimento</label>
                <input id="co-born" className="form-input" type="number" value={form.born_year} onChange={set('born_year')} placeholder="Ex: 1971" min="1900" max={new Date().getFullYear()} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Time atual</label>
              <TeamSelectDropdown teams={teams} value={form.team_id} onChange={id => setForm(f => ({ ...f, team_id: id }))} />
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving} onClick={addRipple}>
                <Ic.Plus />{saving ? 'Salvando…' : coach ? 'Salvar alterações' : 'Adicionar técnico'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'historico' && coach && (
          <div className="modal-body" style={{ overflowY: 'auto' }}>
            <CoachHistoryTab coach={coach} leagues={leagues} teams={teams} onChanged={onHistoryChange} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Coach Highlights ──────────────────────────────────────────────────────────
function CoachHighlights({ coaches }) {
  if (!coaches.length) return null;

  const topChampion = [...coaches].sort((a, b) => (b.title_count || 0) - (a.title_count || 0))[0];
  const topExperienced = [...coaches].sort((a, b) => (b.league_count || 0) - (a.league_count || 0))[0];
  const topVersatile = coaches.reduce((best, c) => {
    const teams = new Set((c.history || []).map(h => h.team_id).filter(Boolean)).size;
    const bestTeams = new Set((best?.history || []).map(h => h.team_id).filter(Boolean)).size;
    return teams > bestTeams ? c : best;
  }, coaches[0]);

  if (!topChampion.title_count && !topExperienced.league_count) return null;

  const cards = [
    { medal: '🏆', label: 'Mais campeão', coach: topChampion, stat: `${topChampion.title_count || 0} título${topChampion.title_count !== 1 ? 's' : ''}` },
    { medal: '📋', label: 'Mais experiente', coach: topExperienced, stat: `${topExperienced.league_count || 0} liga${topExperienced.league_count !== 1 ? 's' : ''}` },
    { medal: '⭐', label: 'Mais versátil', coach: topVersatile, stat: `${new Set((topVersatile?.history || []).map(h => h.team_id).filter(Boolean)).size} time${new Set((topVersatile?.history || []).map(h => h.team_id).filter(Boolean)).size !== 1 ? 's' : ''}` },
  ];

  return (
    <div className="players-highlights" style={{ marginBottom: 28 }}>
      {cards.map(({ medal, label, coach, stat }) => (
        <div key={label} className="highlight-card">
          <div className="highlight-medal">{medal}</div>
          <HighlightCoachPhoto src={coach.image_path} alt={coach.name} />
          <div className="highlight-info">
            <div className="highlight-label">{label}</div>
            <div className="highlight-name">{coach.name}</div>
            <div className="highlight-stat">{stat}</div>
            <div style={{ marginTop: 5 }}>
              <TeamBadge name={coach.team_name} image={coach.team_image} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Coach Profile ─────────────────────────────────────────────────────────────
function CoachProfile({ coachId, onBack }) {
  const [coach, setCoach] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/coaches/${coachId}`)
      .then(r => r.json())
      .then(data => { setCoach(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [coachId]);

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (!coach) return (
    <div className="empty">
      <div className="empty-icon">📋</div>
      <h2 className="empty-title">Técnico não encontrado</h2>
      <button className="btn-secondary" style={{ marginTop: 16 }} onClick={onBack}>← Voltar</button>
    </div>
  );

  const history = coach.history || [];
  const totalTitles = coach.title_count || 0;
  const leagueCount = coach.league_count || 0;
  const teamsCount = new Set(history.map(h => h.team_id).filter(Boolean)).size;

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '0 0 40px' }}>
      <button className="btn-secondary" style={{ marginBottom: 24, fontSize: 13 }} onClick={onBack}>← Voltar</button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, background: 'var(--card-bg)', backdropFilter: 'blur(12px)', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid var(--card-border)' }}>
        <BigCoachPhoto src={coach.image_path} alt={coach.name} />
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>{coach.name}</h1>
          <div style={{ display: 'flex', gap: 10, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14, flexWrap: 'wrap' }}>
            {coach.country && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Globe />{coach.country}</span>}
            {coach.born_year && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ic.Calendar />{coach.born_year}</span>}
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
            {[
              { label: 'Ligas', value: leagueCount, icon: '📋' },
              { label: 'Títulos', value: totalTitles, icon: '🏆' },
              { label: 'Times', value: teamsCount, icon: '🛡️' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center', background: 'var(--bg-surface-2)', borderRadius: 10, padding: '8px 16px', minWidth: 60 }}>
                <div style={{ fontSize: 18 }}>{s.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{s.label}</div>
              </div>
            ))}
          </div>
          <TeamBadge name={coach.team_name} image={coach.team_image} />
        </div>
      </div>

      {coach.team_name && (
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Time atual</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card-bg)', borderRadius: 12, padding: '12px 16px', border: '1px solid var(--card-border)' }}>
            {coach.team_image
              ? <img src={`${UPLOADS}${coach.team_image}`} alt="" width={40} height={40} style={{ borderRadius: 6, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
              : <div style={{ width: 40, height: 40, background: 'var(--bg-surface-2)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🛡️</div>}
            <span style={{ fontWeight: 600 }}>{coach.team_name}</span>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Histórico de Ligas</h2>
          <div style={{ position: 'relative', paddingLeft: 24 }}>
            <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 2, background: 'var(--card-border)' }} />
            {history.map(h => (
              <div key={h.id} style={{ position: 'relative', marginBottom: 16 }}>
                <div style={{ position: 'absolute', left: -20, top: 14, width: 10, height: 10, borderRadius: '50%', background: h.champion ? '#ffd700' : 'var(--accent)', border: '2px solid var(--card-bg, #111118)' }} />
                <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                    {h.league_image
                      ? <img src={`${UPLOADS}${h.league_image}`} alt="" width={24} height={24} style={{ borderRadius: 4, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />
                      : null}
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{h.league_name}</span>
                    {h.season && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{h.season}</span>}
                    {h.champion && <span style={{ fontSize: 11, background: 'linear-gradient(135deg,#b8860b,#ffd700,#b8860b)', color: '#3b2800', borderRadius: 10, padding: '1px 8px', fontWeight: 700 }}>🏆 Campeão</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    {h.placement && <span>{placementIcon(h.placement)} {placementLabel(h.placement)}</span>}
                    {h.team_name && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {h.team_image && <img src={`${UPLOADS}${h.team_image}`} alt="" width={14} height={14} style={{ borderRadius: 2, objectFit: 'contain' }} onError={e => (e.target.style.display = 'none')} />}
                        🛡️ {h.team_name}
                      </span>
                    )}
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

// ── Coaches Page ──────────────────────────────────────────────────────────────
export default function CoachesPage({ profileTarget, onClearTarget }) {
  const [coaches, setCoaches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(() => localStorage.getItem('fc-coaches-view') || 'grid');
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState(null);
  const [sortBy, setSortBy] = useState('recent');
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds] = useState(new Set());
  const [profileCoachId, setProfileCoachId] = useState(null);

  useEffect(() => { localStorage.setItem('fc-coaches-view', view); }, [view]);

  const fetchCoaches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_COACHES);
      const data = await res.json();
      setCoaches(Array.isArray(data) ? data : []);
    } catch { setCoaches([]); }
    finally { setLoading(false); }
  }, []);

  const fetchTeams = useCallback(async () => {
    try {
      const res = await fetch(API_TEAMS);
      const data = await res.json();
      setTeams(Array.isArray(data) ? data : []);
    } catch { setTeams([]); }
  }, []);

  const fetchLeagues = useCallback(async () => {
    try {
      const res = await fetch(API_LEAGUES);
      const data = await res.json();
      setLeagues(Array.isArray(data) ? data : []);
    } catch { setLeagues([]); }
  }, []);

  useEffect(() => {
    fetchCoaches();
    fetchTeams();
    fetchLeagues();
  }, [fetchCoaches, fetchTeams, fetchLeagues]);

  useEffect(() => {
    if (profileTarget) {
      setProfileCoachId(profileTarget);
      onClearTarget?.();
    }
  }, [profileTarget, onClearTarget]);

  const handleSave = async (formData, id) => {
    const res = await fetch(id ? `${API_COACHES}/${id}` : API_COACHES, {
      method: id ? 'PUT' : 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Save failed');
    await fetchCoaches();
  };

  const handleDeleteConfirm = async () => {
    const id = deleteTarget.id;
    setDeleteTarget(null);
    setExitingIds(s => new Set([...s, id]));
    try {
      await fetch(`${API_COACHES}/${id}`, { method: 'DELETE' });
    } finally {
      setTimeout(() => {
        setCoaches(prev => prev.filter(c => c.id !== id));
        setExitingIds(s => { const n = new Set(s); n.delete(id); return n; });
      }, 340);
    }
  };

  if (profileCoachId) {
    return <CoachProfile coachId={profileCoachId} onBack={() => setProfileCoachId(null)} />;
  }

  let filtered = coaches;
  if (teamFilter === 0) {
    filtered = filtered.filter(c => !c.team_id);
  } else if (teamFilter != null) {
    filtered = filtered.filter(c => c.team_id === teamFilter);
  }
  if (search) {
    filtered = filtered.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
  }

  const sorted = [...filtered];
  if (sortBy === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
  else if (sortBy === 'titles') sorted.sort((a, b) => (b.title_count || 0) - (a.title_count || 0));
  else if (sortBy === 'leagues') sorted.sort((a, b) => (b.league_count || 0) - (a.league_count || 0));

  const emptyContent = () => {
    if (search) return (
      <div className="empty">
        <div className="empty-icon">🔍</div>
        <h2 className="empty-title">Nenhum técnico encontrado</h2>
        <p className="empty-desc">Nenhum técnico corresponde a &ldquo;{search}&rdquo;. Tente outro termo.</p>
      </div>
    );
    if (teamFilter != null) {
      const tmName = teamFilter === 0 ? 'sem time' : (teams.find(t => t.id === teamFilter)?.name ?? 'este time');
      return (
        <div className="empty">
          <div className="empty-icon">📋</div>
          <h2 className="empty-title">Nenhum técnico aqui</h2>
          <p className="empty-desc">Não há técnicos cadastrados {teamFilter === 0 ? 'sem time' : `no time ${tmName}`}.</p>
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Adicionar Técnico
          </button>
        </div>
      );
    }
    return (
      <div className="empty">
        <div className="empty-icon">📋</div>
        <h2 className="empty-title">Nenhum técnico cadastrado</h2>
        <p className="empty-desc">Comece adicionando o primeiro técnico à sua coleção.</p>
        <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
          <Ic.Plus /> Adicionar Técnico
        </button>
      </div>
    );
  };

  return (
    <>
      <CoachHighlights coaches={coaches} />

      <div className="page-toolbar">
        <div className="toolbar-left">
          <span className="page-section-title"><Ic.Clipboard /> Técnicos</span>
          <span className="header-badge" aria-label={`${coaches.length} técnicos`}>{coaches.length}</span>
        </div>
        <div className="toolbar-right">
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true"><Ic.Search /></span>
            <input
              className="search-input"
              type="search"
              placeholder="Buscar técnico…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Buscar técnico"
            />
          </div>
          <select
            className="filter-select"
            value={teamFilter == null ? '' : teamFilter === 0 ? '0' : String(teamFilter)}
            onChange={e => {
              const v = e.target.value;
              setTeamFilter(v === '' ? null : v === '0' ? 0 : parseInt(v));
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
            aria-label="Ordenar técnicos"
          >
            <option value="recent">Mais recente</option>
            <option value="name">Nome</option>
            <option value="titles">Mais títulos</option>
            <option value="leagues">Mais ligas</option>
          </select>
          <button className={`btn-icon${view === 'grid' ? ' active' : ''}`} onClick={() => setView('grid')} title="Grade" aria-pressed={view === 'grid'}><Ic.Grid /></button>
          <button className={`btn-icon${view === 'list' ? ' active' : ''}`} onClick={() => setView('list')} title="Lista" aria-pressed={view === 'list'}><Ic.List /></button>
          <button className="btn-primary" onClick={e => { addRipple(e); setModal({}); }}>
            <Ic.Plus /> Novo Técnico
          </button>
        </div>
      </div>

      {loading ? (
        view === 'grid' ? (
          <div className="grid grid--coaches">
            {Array.from({ length: 8 }, (_, i) => <SkeletonCoachCard key={i} />)}
          </div>
        ) : (
          <div className="spinner-wrap"><div className="spinner" /></div>
        )
      ) : sorted.length === 0 ? (
        emptyContent()
      ) : view === 'grid' ? (
        <div className="grid grid--coaches">
          {sorted.map((coach, i) => (
            <CoachCard
              key={coach.id}
              coach={coach}
              index={i}
              exiting={exitingIds.has(coach.id)}
              onEdit={c => setModal({ coach: c })}
              onDelete={setDeleteTarget}
              onProfile={c => setProfileCoachId(c.id)}
            />
          ))}
        </div>
      ) : (
        <div className="list-wrap">
          <table className="list-table">
            <thead>
              <tr>
                <th aria-label="Foto" />
                <th>Técnico</th>
                <th>País</th>
                <th>Nasc.</th>
                <th>Títulos</th>
                <th>Ligas</th>
                <th>Time atual</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((coach, i) => (
                <CoachRow
                  key={coach.id}
                  coach={coach}
                  index={i}
                  exiting={exitingIds.has(coach.id)}
                  onEdit={c => setModal({ coach: c })}
                  onDelete={setDeleteTarget}
                  onProfile={c => setProfileCoachId(c.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal !== null && (
        <CoachModal
          coach={modal.coach}
          teams={teams}
          leagues={leagues}
          onClose={() => setModal(null)}
          onSave={handleSave}
          onHistoryChange={fetchCoaches}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          item={deleteTarget}
          itemLabel="Técnico"
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </>
  );
}
