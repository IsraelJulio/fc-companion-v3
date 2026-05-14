import { useState, useEffect, useCallback } from 'react';

const API = '/api/leagues';
const UPLOADS = '/uploads/';

// ── SVG Icon set ────────────────────────────────────────────────────────────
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
      <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  ),
};

// ── Helpers ──────────────────────────────────────────────────────────────────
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

// ── Sub-components ───────────────────────────────────────────────────────────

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

function CardImage({ src, alt, className }) {
  const [err, setErr] = useState(false);
  if (!src || err) {
    return <div className="card-img-placeholder">⚽</div>;
  }
  return (
    <img
      src={`${UPLOADS}${src}`}
      alt={alt}
      className={className}
      onError={() => setErr(true)}
    />
  );
}

function ListThumb({ src, alt }) {
  const [err, setErr] = useState(false);
  if (!src || err) {
    return <div className="list-thumb-placeholder">⚽</div>;
  }
  return (
    <img
      src={`${UPLOADS}${src}`}
      alt={alt}
      className="list-thumb"
      onError={() => setErr(true)}
    />
  );
}

function EmptyState({ search, onAdd }) {
  if (search) {
    return (
      <div className="empty">
        <div className="empty-icon">🔍</div>
        <h2 className="empty-title">Nenhuma liga encontrada</h2>
        <p className="empty-desc">
          Nenhuma liga corresponde a &ldquo;{search}&rdquo;. Tente outro termo.
        </p>
      </div>
    );
  }
  return (
    <div className="empty">
      <div className="empty-icon">⚽</div>
      <h2 className="empty-title">Nenhuma liga cadastrada</h2>
      <p className="empty-desc">
        Comece adicionando a primeira liga de futebol à sua coleção.
      </p>
      <button className="btn-primary" onClick={e => { addRipple(e); onAdd(); }}>
        <Ic.Plus /> Adicionar Liga
      </button>
    </div>
  );
}

function LeagueCard({ league, index, exiting, onEdit, onDelete }) {
  return (
    <article
      className={`card${exiting ? ' exiting' : ''}`}
      style={{ '--delay': `${index * 55}ms` }}
    >
      <div className="card-img-wrapper">
        <CardImage src={league.image_path} alt={league.name} className="card-img" />
        <div className="card-actions">
          <button
            className="card-action-btn edit"
            title="Editar liga"
            onClick={() => onEdit(league)}
          >
            <Ic.Edit />
          </button>
          <button
            className="card-action-btn del"
            title="Excluir liga"
            onClick={() => onDelete(league)}
          >
            <Ic.Trash />
          </button>
        </div>
      </div>
      <div className="card-body">
        <div className="card-name" title={league.name}>{league.name}</div>
        <div className="card-meta">
          {league.country && (
            <span className="card-meta-item">
              <Ic.Globe />
              {league.country}
            </span>
          )}
          {league.founded_year && (
            <span className="card-meta-item">
              <Ic.Calendar />
              {league.founded_year}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function LeagueRow({ league, index, exiting, onEdit, onDelete }) {
  return (
    <tr
      style={{ '--delay': `${index * 40}ms`, opacity: exiting ? 0 : 1, transition: 'opacity 0.3s ease' }}
    >
      <td className="list-thumb-cell">
        <ListThumb src={league.image_path} alt={league.name} />
      </td>
      <td><span className="list-name">{league.name}</span></td>
      <td><span className="list-muted">{league.country || '—'}</span></td>
      <td><span className="list-muted">{league.founded_year || '—'}</span></td>
      <td>
        <div className="list-actions">
          <button
            className="card-action-btn edit"
            title="Editar"
            onClick={() => onEdit(league)}
          >
            <Ic.Edit />
          </button>
          <button
            className="card-action-btn del"
            title="Excluir"
            onClick={() => onDelete(league)}
          >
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
    founded_year: league?.founded_year ?? '',
    image: null,
  });
  const [preview, setPreview] = useState(
    league?.image_path ? `${UPLOADS}${league.image_path}` : null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm((f) => ({ ...f, image: file }));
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
    fd.append('founded_year', form.founded_year);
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
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <h2 className="modal-title" id="modal-title">
            {league ? 'Editar Liga' : 'Nova Liga'}
          </h2>
          <button className="modal-close" onClick={onClose} aria-label="Fechar">
            <Ic.X />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          {/* Image upload */}
          <div className="img-upload">
            <input type="file" accept="image/*" onChange={handleFile} aria-label="Imagem da liga" />
            {preview ? (
              <>
                <img src={preview} className="img-preview" alt="Pré-visualização" />
                <div className="img-preview-overlay">
                  <Ic.Camera /> Trocar imagem
                </div>
              </>
            ) : (
              <div className="img-upload-placeholder">
                <span className="up-icon"><Ic.Camera /></span>
                <span className="up-label">Clique para adicionar imagem</span>
                <span className="up-hint">PNG, JPG, WebP — máx. 5 MB</span>
              </div>
            )}
          </div>

          {/* Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="lg-name">Nome da Liga *</label>
            <input
              id="lg-name"
              className="form-input"
              value={form.name}
              onChange={set('name')}
              placeholder="Ex: Premier League"
              autoFocus
            />
          </div>

          {/* Country & Year */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="lg-country">País</label>
              <input
                id="lg-country"
                className="form-input"
                value={form.country}
                onChange={set('country')}
                placeholder="Ex: Inglaterra"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="lg-year">Fundação</label>
              <input
                id="lg-year"
                className="form-input"
                type="number"
                value={form.founded_year}
                onChange={set('founded_year')}
                placeholder="Ex: 1992"
                min="1800"
                max={new Date().getFullYear()}
              />
            </div>
          </div>

          {error && (
            <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>
          )}

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
              onClick={addRipple}
            >
              <Ic.Plus />
              {saving ? 'Salvando…' : league ? 'Salvar alterações' : 'Adicionar liga'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ league, onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
        <div className="modal-body" style={{ padding: '36px 28px 28px', textAlign: 'center' }}>
          <div className="del-icon-wrap">
            <Ic.Warning />
          </div>
          <h2 className="del-title" id="del-title">Excluir Liga</h2>
          <p className="del-desc">
            Tem certeza que deseja excluir{' '}
            <span className="del-name">{league.name}</span>?{' '}
            Esta ação não pode ser desfeita.
          </p>
          <div className="modal-footer" style={{ justifyContent: 'center' }}>
            <button className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn-danger" onClick={onConfirm}>
              Sim, excluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(() => localStorage.getItem('fc-view') || 'grid');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);       // null | { league? }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds] = useState(new Set());

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fc-theme', theme);
  }, [theme]);

  // Persist view preference
  useEffect(() => { localStorage.setItem('fc-view', view); }, [view]);

  // Fetch leagues
  const fetchLeagues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API);
      const data = await res.json();
      setLeagues(Array.isArray(data) ? data : []);
    } catch {
      setLeagues([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeagues(); }, [fetchLeagues]);

  // Save (create or update)
  const handleSave = async (formData, id) => {
    const res = await fetch(id ? `${API}/${id}` : API, {
      method: id ? 'PUT' : 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Save failed');
    await fetchLeagues();
  };

  // Delete with exit animation
  const handleDeleteConfirm = async () => {
    const id = deleteTarget.id;
    setDeleteTarget(null);
    setExitingIds((s) => new Set([...s, id]));
    try {
      await fetch(`${API}/${id}`, { method: 'DELETE' });
    } finally {
      setTimeout(() => {
        setLeagues((prev) => prev.filter((l) => l.id !== id));
        setExitingIds((s) => { const n = new Set(s); n.delete(id); return n; });
      }, 340);
    }
  };

  const filtered = leagues.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase())
  );

  const toggleTheme = (e) => {
    addRipple(e);
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      <Background />

      <div className="app">
        {/* ── Header ── */}
        <header className="header">
          <div className="header-inner">
            {/* Brand */}
            <div className="header-brand">
              <div className="header-logo" aria-hidden="true">⚽</div>
              <span className="header-title">FC Companion</span>
              <span className="header-badge" aria-label={`${leagues.length} ligas`}>
                {leagues.length}
              </span>
            </div>

            <div className="flex-1" />

            {/* Search */}
            <div className="search-wrap">
              <span className="search-icon" aria-hidden="true"><Ic.Search /></span>
              <input
                className="search-input"
                type="search"
                placeholder="Buscar liga…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar liga"
              />
            </div>

            {/* Controls */}
            <div className="header-controls">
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
              <button
                className="btn-icon"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
                aria-label="Alternar tema"
              >
                {theme === 'dark' ? <Ic.Sun /> : <Ic.Moon />}
              </button>
              <button
                className="btn-primary"
                onClick={(e) => { addRipple(e); setModal({}); }}
              >
                <Ic.Plus /> Nova Liga
              </button>
            </div>
          </div>
        </header>

        {/* ── Main ── */}
        <main className="main">
          {loading ? (
            view === 'grid' ? (
              <div className="grid">
                {Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : (
              <div className="spinner-wrap"><div className="spinner" /></div>
            )
          ) : filtered.length === 0 ? (
            <EmptyState search={search} onAdd={() => setModal({})} />
          ) : view === 'grid' ? (
            <div className="grid">
              {filtered.map((league, i) => (
                <LeagueCard
                  key={league.id}
                  league={league}
                  index={i}
                  exiting={exitingIds.has(league.id)}
                  onEdit={(l) => setModal({ league: l })}
                  onDelete={setDeleteTarget}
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
                    <th>Fundação</th>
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
                      onEdit={(l) => setModal({ league: l })}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* ── Modals ── */}
      {modal !== null && (
        <LeagueModal
          league={modal.league}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          league={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </>
  );
}
