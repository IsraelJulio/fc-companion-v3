import { useState, useEffect, useRef } from 'react';

export default function SearchableSelect({ options, value, onChange, placeholder, emptyLabel }) {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState('');
  const containerRef        = useRef(null);
  const inputRef            = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (!containerRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const filtered = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase().trim())
  );

  const selected = options.find(opt => opt.value === value);

  const handleSelect = (opt) => {
    onChange(opt.value);
    setSearch('');
    setOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange(null);
    setSearch('');
  };

  return (
    <div ref={containerRef} className="searchable-select">
      <div
        className={`searchable-select-trigger${open ? ' open' : ''}`}
        onClick={() => setOpen(o => !o)}
      >
        <span className={selected ? 'ss-selected-label' : 'ss-placeholder'}>
          {selected ? selected.label : placeholder}
        </span>
        <div className="ss-trigger-icons">
          {selected && (
            <button className="ss-clear-btn" onClick={handleClear} type="button">✕</button>
          )}
          <span className={`ss-chevron${open ? ' up' : ''}`}>▾</span>
        </div>
      </div>

      {open && (
        <div className="searchable-select-dropdown">
          <div className="ss-search-wrapper">
            <span className="ss-search-icon">🔍</span>
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar..."
              className="ss-search-input"
              onClick={e => e.stopPropagation()}
            />
            {search && (
              <button className="ss-clear-search" type="button" onClick={() => setSearch('')}>✕</button>
            )}
          </div>

          <ul className="ss-options-list">
            <li
              className={`ss-option${value == null ? ' active' : ''}`}
              onClick={() => handleSelect({ value: null, label: emptyLabel })}
            >
              {emptyLabel}
            </li>

            {filtered.length === 0 ? (
              <li className="ss-no-results">Nenhum resultado para "{search}"</li>
            ) : (
              filtered.map(opt => (
                <li
                  key={opt.value}
                  className={`ss-option${opt.value === value ? ' active' : ''}`}
                  onClick={() => handleSelect(opt)}
                >
                  {opt.icon && <span className="ss-option-icon">{opt.icon}</span>}
                  {opt.label}
                  {opt.count !== undefined && (
                    <span className="ss-option-count">{opt.count}</span>
                  )}
                </li>
              ))
            )}
          </ul>

          {search && filtered.length > 0 && (
            <div className="ss-results-count">
              {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
