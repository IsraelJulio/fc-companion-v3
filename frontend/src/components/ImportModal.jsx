import { useState, useEffect, useRef, useMemo } from 'react';

const IcX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IcUpload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);
const IcDownload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const LEAGUE_IMPORT_EXAMPLES = {
  league_history: [
    { player_name: 'Erling Haaland', team_name: 'Manchester City', season: '2023/24', goals: 28, assists: 5, placement: 1, champion: true },
    { player_name: 'Bukayo Saka',    team_name: 'Arsenal',         season: '2023/24', goals: 16, assists: 11 },
    { player_name: 'Mohamed Salah',  team_name: 'Liverpool',       season: '2023/24', goals: 18, assists: 9, placement: 3 },
  ],
  league_weekly: [
    {
      week_label: 'Rodada 12', week_start: '2024-11-11', week_end: '2024-11-17',
      players: [
        { player_name: 'Erling Haaland',  team_name: 'Manchester City',   position: 1, note: 'Hat-trick na rodada' },
        { player_name: 'Bukayo Saka',     team_name: 'Arsenal',           position: 2, note: '2 gols e 1 assistência' },
        { player_name: 'Mohamed Salah',   team_name: 'Liverpool',         position: 3 },
        { player_name: 'Phil Foden',      team_name: 'Manchester City',   position: 4 },
        { player_name: 'Marcus Rashford', team_name: 'Manchester United', position: 5 },
      ],
    },
    {
      week_label: 'Rodada 13', week_start: '2024-11-18', week_end: '2024-11-24',
      players: [
        { player_name: 'Cole Palmer',   team_name: 'Chelsea',      position: 1 },
        { player_name: 'Ollie Watkins', team_name: 'Aston Villa',  position: 2 },
      ],
    },
  ],
};

const LEAGUE_IMPORT_TIPS = {
  league_history: [
    'player_name + team_name identificam o jogador',
    'Se o jogador não existir, ele será criado automaticamente com o time informado',
    'Se o time também não existir, ele será criado automaticamente',
    'season é obrigatório (ex: "2023/24")',
    'Se o jogador já tem registro nesta liga+temporada, os dados são atualizados',
    'goals e assists somam ao total do jogador automaticamente via trigger',
  ],
  league_weekly: [
    'week_label identifica a semana — se já existir, os dados são atualizados',
    'week_start e week_end são opcionais',
    'players: máximo 10 por semana, position de 1 a 10',
    'player_name + team_name identificam o jogador',
    'Se o jogador não existir, ele será criado automaticamente',
    'Se o time também não existir, ele será criado automaticamente',
  ],
};

const IMPORT_EXAMPLES = {
  leagues: [
    { name: 'Premier League', season: '2023/24', country: 'Inglaterra', image_url: 'https://upload.wikimedia.org/wikipedia/en/f/f2/Premier_League_Logo.svg' },
    { name: 'La Liga', season: '2023/24', country: 'Espanha', image_url: 'https://upload.wikimedia.org/wikipedia/commons/1/13/LaLiga_logo_2023.svg' },
    { name: 'Bundesliga', season: '2023/24', country: 'Alemanha' },
  ],
  teams: [
    { name: 'Arsenal', country: 'Inglaterra', founded_year: 1886, image_url: 'https://upload.wikimedia.org/wikipedia/en/5/53/Arsenal_FC.svg', leagues: [{ league_name: 'Premier League', season: '2023/24', placement: 2, champion: false }] },
    { name: 'Barcelona', country: 'Espanha', founded_year: 1899, image_url: 'https://upload.wikimedia.org/wikipedia/en/4/47/FC_Barcelona_%28crest%29.svg', leagues: [{ league_name: 'La Liga', season: '2023/24', placement: 1, champion: true }] },
    { name: 'Bayern Munich', country: 'Alemanha', founded_year: 1900 },
  ],
  players: [
    { name: 'Erling Haaland', positions: 'Centroavante', overall: 91, potential: 93, birth_date: '2000-07-21', nationality: 'Norueguês', skills: 'Finalização, Força, Cabeceio', team_name: 'Manchester City', image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Erling_Haaland_Euro_2020_qual.jpg/400px-Erling_Haaland_Euro_2020_qual.jpg' },
    { name: 'Bukayo Saka', positions: 'Ponta Direita, Meia Atacante', overall: 87, potential: 92, birth_date: '2001-09-05', nationality: 'Inglês', skills: 'Drible, Velocidade, Passe', team_name: 'Arsenal' },
    { name: 'Vinicius Jr', positions: 'Ponta Esquerda, Atacante', overall: 90, potential: 93, birth_date: '2000-07-12', nationality: 'Brasileiro', skills: 'Drible, Velocidade, Finalização', team_name: 'Real Madrid' },
  ],
  awards: [
    { league_name: 'Premier League', season: '2023/24', category: 'top_scorers', player_name: 'Erling Haaland', position_in_ranking: 1, stat_value: 27 },
    { league_name: 'Premier League', season: '2023/24', category: 'top_scorers', player_name: 'Cole Palmer', position_in_ranking: 2, stat_value: 22 },
    { league_name: 'Premier League', season: '2023/24', category: 'top_assists', player_name: 'Bukayo Saka', position_in_ranking: 1, stat_value: 15 },
    { league_name: 'Premier League', season: '2023/24', category: 'top_goalkeepers', player_name: 'David Raya', position_in_ranking: 1, stat_value: 8 },
  ],
};

const IMPORT_CONFIG = {
  leagues: { label: 'Ligas',     icon: '🏆', endpoint: '/api/import/leagues', previewFields: ['season', 'country'] },
  teams:   { label: 'Times',     icon: '🛡️', endpoint: '/api/import/teams',   previewFields: ['country', 'founded_year'] },
  players: { label: 'Jogadores', icon: '👤', endpoint: '/api/import/players', previewFields: ['positions', 'overall', 'potential', 'nationality', 'team_name'] },
  league_history: {
    label: 'Histórico de Jogadores', icon: '📊',
    getEndpoint: (leagueId) => `/api/leagues/${leagueId}/import/history`,
    previewFields: ['team_name', 'season', 'goals', 'assists'],
    nameField: 'player_name', hasImage: false,
  },
  league_weekly: {
    label: 'Melhores da Semana', icon: '🌟',
    getEndpoint: (leagueId) => `/api/leagues/${leagueId}/import/weekly`,
    previewFields: [],
    nameField: 'week_label', hasImage: false,
  },
  awards: {
    label: 'Prêmios', icon: '🏅', endpoint: '/api/import/awards',
    nameField: 'player_name', hasImage: false,
    previewFields: ['league_name', 'season', 'category', 'position_in_ranking', 'stat_value'],
    validateFn: (item) => {
      if (!item.season?.trim()) return "Campo 'season' é obrigatório";
      if (!['top_scorers', 'top_assists', 'top_goalkeepers'].includes(item.category)) return "category inválida (use: top_scorers, top_assists, top_goalkeepers)";
      if (!item.player_name && !item.player_id) return "player_name ou player_id é obrigatório";
      if (!item.league_name && !item.league_id) return "league_name ou league_id é obrigatório";
      const pos = parseInt(item.position_in_ranking);
      if (!pos || pos < 1 || pos > 5) return "position_in_ranking deve ser entre 1 e 5";
      return null;
    },
  },
};

const STEP_LABELS = [['1', 'Editar'], ['2', 'Preview'], ['3', 'Resultado']];
const BATCH_SIZE = 30;
const CONCURRENT_BATCHES = 3;
const LARGE_PREVIEW_THRESHOLD = 200;

const PHASE_LABELS = {
  reading: 'Lendo arquivo...',
  parsing: 'Processando JSON...',
  importing: 'Importando registros...',
};

function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '...';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}

function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function runImportInChunks(data, endpoint, { onProgress, cancelRef } = {}) {
  const chunks = [];
  for (let i = 0; i < data.length; i += BATCH_SIZE) chunks.push(data.slice(i, i + BATCH_SIZE));

  let created = 0, updated = 0, errors = 0, warnings = 0;
  let done = 0;
  const results = [];
  const startTime = Date.now();

  for (let i = 0; i < chunks.length; i += CONCURRENT_BATCHES) {
    if (cancelRef?.current) return { created, updated, errors, warnings, results, cancelled: true };

    const group = chunks.slice(i, i + CONCURRENT_BATCHES);
    const responses = await Promise.all(
      group.map(chunk =>
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: chunk, total_count: data.length }),
        }).then(r => r.json())
      )
    );

    for (const r of responses) {
      results.push(...(r.results || []));
      created  += r.summary?.created  || 0;
      updated  += r.summary?.updated  || 0;
      errors   += r.summary?.errors   || 0;
      warnings += r.summary?.warnings || 0;
      done++;
    }

    if (onProgress) {
      const elapsed = (Date.now() - startTime) / 1000;
      const rate = done / Math.max(elapsed, 0.1);
      const remaining = (chunks.length - done) / Math.max(rate, 0.001);
      onProgress({
        percent: Math.round((done / chunks.length) * 100),
        completedRecords: Math.min(done * BATCH_SIZE, data.length),
        totalRecords: data.length,
        created, updated, errors,
        eta: formatTime(remaining),
      });
    }
  }

  return { created, updated, errors, warnings, results, cancelled: false };
}

export default function ImportModal({ entity, onClose, onSuccess, existingItems = [], leagueId = null }) {
  const config = IMPORT_CONFIG[entity];
  const isLeagueType = entity === 'league_history' || entity === 'league_weekly';
  const endpoint = config.getEndpoint ? config.getEndpoint(leagueId) : config.endpoint;

  // Mode toggle
  const [importMode, setImportMode] = useState('single');

  // Single mode state
  const [step, setStep] = useState(1);
  const initialExample = isLeagueType ? LEAGUE_IMPORT_EXAMPLES[entity] : IMPORT_EXAMPLES[entity];
  const [jsonText, setJsonText] = useState(() => JSON.stringify(initialExample, null, 2));
  const [jsonError, setJsonError] = useState(null);
  const [parsedData, setParsedData] = useState(initialExample);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [availableLeagues, setAvailableLeagues] = useState([]);
  const [fileInfo, setFileInfo] = useState(null);
  const [progress, setProgress] = useState(null);
  const cancelledRef = useRef(false);

  // Folder mode state
  const [folderFiles, setFolderFiles] = useState([]);
  const [folderStatus, setFolderStatus] = useState(null);
  const [filePhase, setFilePhase] = useState(null);
  const [currentFileProgress, setCurrentFileProgress] = useState(null);
  const [globalResults, setGlobalResults] = useState(null);
  const [expandedFiles, setExpandedFiles] = useState(new Set());

  useEffect(() => {
    if (entity === 'teams') {
      fetch('/api/leagues').then(r => r.json()).then(d => setAvailableLeagues(Array.isArray(d) ? d : [])).catch(() => {});
    }
  }, [entity]);

  useEffect(() => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed)) throw new Error('O JSON deve ser um array [ ... ]');
      setParsedData(parsed);
      setJsonError(null);
    } catch (err) {
      setParsedData(null);
      setJsonError(err.message);
    }
  }, [jsonText]);

  const preview = useMemo(() => {
    if (!parsedData) return [];
    return parsedData.map((item, i) => {
      if (config.validateFn) {
        const err = config.validateFn(item);
        return { index: i, item, action: err ? 'error' : 'create', error: err };
      }
      if (!item.name?.trim()) return { index: i, item, action: 'error', error: "Campo 'name' é obrigatório" };
      const existing = existingItems.find(e =>
        (item.id && e.id == item.id) ||
        (e.name?.toLowerCase() === item.name.trim().toLowerCase())
      );
      return { index: i, item, action: existing ? 'update' : 'create' };
    });
  }, [parsedData, existingItems, config]);

  const countsByAction = preview.reduce((acc, p) => { acc[p.action] = (acc[p.action] || 0) + 1; return acc; }, {});
  const allErrors = preview.length > 0 && preview.every(p => p.action === 'error');
  const isLargeFile = parsedData && parsedData.length > LARGE_PREVIEW_THRESHOLD;

  const switchMode = (mode) => {
    if (importing) return;
    setImportMode(mode);
    if (mode === 'folder') {
      setStep(1);
      setImportResult(null);
      setProgress(null);
    } else {
      setFolderFiles([]);
      setFolderStatus(null);
      setFilePhase(null);
      setCurrentFileProgress(null);
      setGlobalResults(null);
    }
  };

  const handleFileLoad = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    setFileInfo(`${file.name} (${sizeMB} MB)`);
    try {
      const text = await file.text();
      JSON.parse(text);
      setJsonText(text);
    } catch (err) {
      setJsonError('Erro ao ler o arquivo: ' + err.message);
    }
    e.target.value = '';
  };

  const handleFolderSelect = (event) => {
    const allFiles = Array.from(event.target.files);
    const jsonFiles = allFiles
      .filter(f => f.name.endsWith('.json'))
      .sort((a, b) => a.name.localeCompare(b.name));
    setFolderFiles(jsonFiles);
    setFolderStatus(null);
    setGlobalResults(null);
    setExpandedFiles(new Set());
    event.target.value = '';
  };

  const handleImport = async () => {
    if (!parsedData) return;
    setImporting(true);
    cancelledRef.current = false;

    try {
      if (isLeagueType) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: parsedData }),
        });
        const result = await res.json();
        setImportResult(result);
      } else {
        const result = await runImportInChunks(parsedData, endpoint, {
          cancelRef: cancelledRef,
          onProgress: (p) => setProgress(p),
        });
        setImportResult({
          success: true,
          summary: { total: parsedData.length, created: result.created, updated: result.updated, errors: result.errors, warnings: result.warnings },
          results: result.results,
        });
      }
    } catch (err) {
      setImportResult({
        success: false,
        summary: { total: 0, created: 0, updated: 0, errors: 1, warnings: 0 },
        results: [{ index: 0, action: 'error', name: null, error: err.message }],
      });
    }

    setImporting(false);
    setProgress(null);
    setStep(3);
  };

  const processFolderSequentially = async () => {
    if (folderFiles.length === 0) return;
    setImporting(true);
    cancelledRef.current = false;

    const globalAcc = { created: 0, updated: 0, errors: 0, warnings: 0 };
    const fileResults = [];

    for (let i = 0; i < folderFiles.length; i++) {
      if (cancelledRef.current) break;

      const file = folderFiles[i];
      setFolderStatus({
        total: folderFiles.length,
        current: i + 1,
        currentFileName: file.name,
        currentFileSize: (file.size / 1024).toFixed(1) + ' KB',
        done: false,
        filesCompleted: [...fileResults],
      });
      setCurrentFileProgress(null);

      try {
        setFilePhase('reading');
        const text = await file.text();
        await new Promise(resolve => setTimeout(resolve, 30));

        setFilePhase('parsing');
        await new Promise(resolve => setTimeout(resolve, 30));
        let data;
        try {
          data = JSON.parse(text);
        } catch (err) {
          fileResults.push({ fileName: file.name, status: 'error', error: `JSON inválido: ${err.message}`, created: 0, updated: 0, errors: 1, warnings: 0, records: 0 });
          continue;
        }

        if (!Array.isArray(data)) {
          fileResults.push({ fileName: file.name, status: 'error', error: 'O arquivo não contém um array JSON', created: 0, updated: 0, errors: 1, warnings: 0, records: 0 });
          continue;
        }

        setFilePhase('importing');
        const result = await runImportInChunks(data, endpoint, {
          cancelRef: cancelledRef,
          onProgress: (p) => setCurrentFileProgress(p),
        });

        globalAcc.created  += result.created;
        globalAcc.updated  += result.updated;
        globalAcc.errors   += result.errors;
        globalAcc.warnings += result.warnings;

        const fileStatus = result.cancelled ? 'cancelled'
          : result.errors > 0 ? 'error'
          : result.warnings > 0 ? 'warning'
          : 'success';

        fileResults.push({
          fileName: file.name,
          status: fileStatus,
          records: data.length,
          created: result.created,
          updated: result.updated,
          errors: result.errors,
          warnings: result.warnings,
          results: result.results,
        });

        if (result.cancelled) break;

      } catch (err) {
        fileResults.push({ fileName: file.name, status: 'error', error: err.message, created: 0, updated: 0, errors: 1, warnings: 0, records: 0 });
      }
    }

    setFolderStatus({
      total: folderFiles.length,
      current: fileResults.length,
      currentFileName: null,
      done: true,
      filesCompleted: fileResults,
      wasCancelled: cancelledRef.current,
    });
    setGlobalResults({ ...globalAcc, filesProcessed: fileResults.length });
    setImporting(false);
    setFilePhase(null);
    setCurrentFileProgress(null);
  };

  const toggleFileExpanded = (i) => {
    setExpandedFiles(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  };

  const stepperItem = (n, label, i) => {
    const stepNum = parseInt(n);
    const active = step === stepNum;
    const done = step > stepNum;
    return (
      <div key={n} style={{ display: 'flex', alignItems: 'center', gap: i < 2 ? 0 : undefined }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: done ? '#00c853' : active ? 'var(--accent)' : 'var(--bg-surface-2)', color: (done || active) ? '#fff' : 'var(--text-secondary)', flexShrink: 0 }}>
            {done ? '✓' : n}
          </div>
          <span style={{ fontSize: 12, fontWeight: active ? 700 : 500, color: active ? 'var(--text)' : 'var(--text-secondary)' }}>{label}</span>
        </div>
        {i < 2 && <div style={{ width: 32, height: 1, background: step > stepNum ? '#00c853' : 'var(--border)', margin: '0 6px' }} />}
      </div>
    );
  };

  const folderIsSelecting = importMode === 'folder' && !importing && !folderStatus?.done;
  const folderIsProcessing = importMode === 'folder' && importing;
  const folderIsDone = importMode === 'folder' && !importing && folderStatus?.done;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: 'var(--card-bg)', borderRadius: 18, width: '100%', maxWidth: 700, maxHeight: '94vh', display: 'flex', flexDirection: 'column', border: '1px solid var(--card-border)', backdropFilter: 'blur(16px)', boxShadow: '0 8px 40px rgba(0,0,0,0.5)' }}>

        {/* Header */}
        <div style={{ padding: '18px 22px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Importar {config.label} via JSON</h2>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>Registros existentes serão atualizados, novos serão criados automaticamente</div>
            </div>
            <button onClick={onClose} disabled={importing} style={{ background: 'none', border: 'none', cursor: importing ? 'not-allowed' : 'pointer', color: 'var(--text-secondary)', padding: 4, flexShrink: 0 }}><IcX /></button>
          </div>

          {/* Mode toggle — hidden for league-specific imports */}
          <div style={{ display: isLeagueType ? 'none' : 'flex', gap: 3, marginBottom: 12, background: 'var(--bg-surface)', borderRadius: 8, padding: 3, width: 'fit-content' }}>
            {[['single', '📄 Arquivo único'], ['folder', '📁 Pasta']].map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => switchMode(mode)}
                disabled={importing}
                style={{
                  padding: '5px 14px', borderRadius: 6, border: 'none',
                  cursor: importing ? 'not-allowed' : 'pointer',
                  fontSize: 12, fontWeight: 600,
                  background: importMode === mode ? 'var(--accent)' : 'transparent',
                  color: importMode === mode ? '#fff' : 'var(--text-secondary)',
                  transition: 'all 0.15s',
                }}
              >{label}</button>
            ))}
          </div>

          {/* Stepper only in single mode */}
          {importMode === 'single' && (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {STEP_LABELS.map(([n, label], i) => stepperItem(n, label, i))}
            </div>
          )}
        </div>

        {/* ═══ FOLDER: file selection ═══ */}
        {folderIsSelecting && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="file"
                id="folder-input"
                webkitdirectory=""
                multiple
                onChange={handleFolderSelect}
                style={{ display: 'none' }}
              />
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  onClick={() => document.getElementById('folder-input').click()}
                  style={{ padding: '8px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  📁 Selecionar Pasta
                </button>
                {folderFiles.length > 0 && (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {folderFiles.length} arquivo(s) .json encontrado(s)
                  </span>
                )}
              </div>

              {folderFiles.length === 0 ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '48px 0', color: 'var(--text-secondary)' }}>
                  <div style={{ fontSize: 40 }}>📁</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Nenhuma pasta selecionada</div>
                  <div style={{ fontSize: 12, textAlign: 'center', maxWidth: 300 }}>Selecione uma pasta contendo arquivos .json para importar em sequência</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    Arquivos a importar ({folderFiles.length}) — ordenados por nome
                  </div>
                  {folderFiles.map((file, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'var(--bg-surface)', borderRadius: 6, fontSize: 12 }}>
                      <span style={{ color: 'var(--text-secondary)', minWidth: 22, textAlign: 'right', fontSize: 11 }}>{i + 1}</span>
                      <span style={{ flex: 1, fontWeight: 500 }}>📄 {file.name}</span>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{(file.size / 1024).toFixed(1)} KB</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={onClose} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>Cancelar</button>
              <button
                onClick={processFolderSequentially}
                disabled={folderFiles.length === 0}
                style={{ flex: 2, fontSize: 13, padding: '9px 0', background: folderFiles.length > 0 ? 'var(--accent)' : 'var(--bg-surface-2)', color: folderFiles.length > 0 ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: 8, cursor: folderFiles.length > 0 ? 'pointer' : 'not-allowed', fontWeight: 700 }}
              >
                {folderFiles.length > 0 ? `Importar ${folderFiles.length} arquivo(s)` : 'Importar Pasta'}
              </button>
            </div>
          </>
        )}

        {/* ═══ FOLDER: processing ═══ */}
        {folderIsProcessing && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Overall progress bar */}
              <div style={{ background: 'var(--bg-surface)', borderRadius: 12, padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>📁 Importando pasta</span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {(folderStatus?.current ?? 0)} de {folderStatus?.total ?? folderFiles.length} arquivos
                  </span>
                </div>
                <div style={{ height: 8, background: 'var(--bg-surface-2)', borderRadius: 4, overflow: 'hidden', marginBottom: 4 }}>
                  <div style={{ height: '100%', width: `${Math.round(((folderStatus?.current ?? 0) / (folderStatus?.total ?? folderFiles.length)) * 100)}%`, background: 'var(--accent)', borderRadius: 4, transition: 'width 0.4s ease' }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'right' }}>
                  {Math.round(((folderStatus?.current ?? 0) / (folderStatus?.total ?? folderFiles.length)) * 100)}% geral
                </div>
              </div>

              {/* Current file progress */}
              {folderStatus?.currentFileName && (
                <div style={{ background: 'var(--bg-surface)', borderRadius: 12, padding: '14px 16px', borderLeft: '3px solid var(--accent)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 3 }}>Arquivo atual</div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
                    📄 {folderStatus.currentFileName}
                    {folderStatus.currentFileSize ? <span style={{ fontWeight: 400, color: 'var(--text-secondary)', fontSize: 11, marginLeft: 6 }}>({folderStatus.currentFileSize})</span> : null}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: filePhase === 'importing' && currentFileProgress ? 8 : 0 }}>
                    {PHASE_LABELS[filePhase] ?? 'Processando...'}
                  </div>
                  {filePhase === 'importing' && currentFileProgress && (
                    <>
                      <div style={{ height: 6, background: 'var(--bg-surface-2)', borderRadius: 3, overflow: 'hidden', marginBottom: 4 }}>
                        <div style={{ height: '100%', width: `${currentFileProgress.percent}%`, background: '#00c853', borderRadius: 3, transition: 'width 0.3s ease' }} />
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {currentFileProgress.percent}% · {currentFileProgress.completedRecords.toLocaleString('pt-BR')} / {currentFileProgress.totalRecords.toLocaleString('pt-BR')} registros · ETA {currentFileProgress.eta}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* File list with statuses */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {folderFiles.map((file, i) => {
                  const completed = folderStatus?.filesCompleted?.find(f => f.fileName === file.name);
                  const isCurrent = folderStatus?.currentFileName === file.name;

                  let icon = '⬜', textColor = 'var(--text-secondary)', rowBg = 'transparent';
                  if (completed) {
                    if (completed.status === 'success') { icon = '✅'; textColor = '#00c853'; rowBg = '#00c85308'; }
                    else if (completed.status === 'warning') { icon = '⚠️'; textColor = '#f59e0b'; rowBg = '#f59e0b08'; }
                    else { icon = '❌'; textColor = '#ef4444'; rowBg = '#ef444408'; }
                  } else if (isCurrent) {
                    icon = '⏳'; textColor = 'var(--accent)'; rowBg = 'var(--bg-surface)';
                  }

                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', background: rowBg, borderRadius: 6, fontSize: 12 }}>
                      <span style={{ minWidth: 18, textAlign: 'center', fontSize: 13 }}>{icon}</span>
                      <span style={{ flex: 1, fontWeight: isCurrent ? 700 : 500, color: completed || isCurrent ? 'var(--text)' : 'var(--text-secondary)' }}>
                        {file.name}
                      </span>
                      {completed && (
                        <span style={{ fontSize: 11, color: textColor }}>
                          {completed.status === 'error'
                            ? (completed.error?.slice(0, 40) ?? 'Erro')
                            : `${completed.created} criados${completed.updated ? `, ${completed.updated} atualizados` : ''}`}
                        </span>
                      )}
                      {isCurrent && <span style={{ fontSize: 11, color: textColor, fontStyle: 'italic' }}>em andamento...</span>}
                    </div>
                  );
                })}
              </div>

              {/* Accumulated totals */}
              {(folderStatus?.filesCompleted?.length ?? 0) > 0 && (() => {
                const acc = (folderStatus.filesCompleted ?? []).reduce(
                  (a, f) => ({ created: a.created + (f.created || 0), updated: a.updated + (f.updated || 0), errors: a.errors + (f.errors || 0), warnings: a.warnings + (f.warnings || 0) }),
                  { created: 0, updated: 0, errors: 0, warnings: 0 }
                );
                return (
                  <div style={{ background: 'var(--bg-surface)', borderRadius: 10, padding: '10px 14px', display: 'flex', gap: 16, fontSize: 12, flexWrap: 'wrap' }}>
                    <span style={{ color: '#00c853' }}>✅ {acc.created.toLocaleString('pt-BR')} criados</span>
                    <span style={{ color: '#f59e0b' }}>🔄 {acc.updated.toLocaleString('pt-BR')} atualizados</span>
                    <span style={{ color: '#ef4444' }}>❌ {acc.errors.toLocaleString('pt-BR')} erros</span>
                    {acc.warnings > 0 && <span style={{ color: '#a855f7' }}>⚠️ {acc.warnings.toLocaleString('pt-BR')} avisos</span>}
                  </div>
                );
              })()}
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={() => { cancelledRef.current = true; }} className="btn-secondary" style={{ width: '100%', fontSize: 13 }}>
                ■ Cancelar
              </button>
            </div>
          </>
        )}

        {/* ═══ FOLDER: result ═══ */}
        {folderIsDone && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>
                  {folderStatus.wasCancelled ? '⚠️ Importação cancelada' : '✅ Pasta importada com sucesso'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {folderStatus.filesCompleted.length} de {folderStatus.total} arquivo(s) processado(s)
                </div>
              </div>

              {globalResults && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
                  {[
                    { label: 'Criados',      value: globalResults.created,  color: '#00c853', bg: '#00c85320' },
                    { label: 'Atualizados',  value: globalResults.updated,  color: '#f59e0b', bg: '#f59e0b20' },
                    { label: 'Erros',        value: globalResults.errors,   color: '#ef4444', bg: '#ef444420' },
                    { label: 'Avisos',       value: globalResults.warnings, color: '#a855f7', bg: '#a855f720' },
                  ].map(({ label, value, color, bg }) => (
                    <div key={label} style={{ background: bg, borderRadius: 10, padding: '12px 14px', textAlign: 'center' }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value.toLocaleString('pt-BR')}</div>
                      <div style={{ fontSize: 11, color, opacity: 0.85, marginTop: 2 }}>{label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Per-file accordion */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 2 }}>Resultado por arquivo</div>
                {folderStatus.filesCompleted.map((f, i) => {
                  const expanded = expandedFiles.has(i);
                  const icon = f.status === 'success' ? '✅' : f.status === 'warning' ? '⚠️' : f.status === 'cancelled' ? '⏹️' : '❌';
                  const statusColor = f.status === 'success' ? '#00c853' : f.status === 'warning' ? '#f59e0b' : '#ef4444';
                  return (
                    <div key={i} style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                      <button
                        onClick={() => toggleFileExpanded(i)}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-surface)', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 12 }}
                      >
                        <span>{icon}</span>
                        <span style={{ flex: 1, fontWeight: 600, color: 'var(--text)' }}>{f.fileName}</span>
                        {f.status === 'error' && !f.records
                          ? <span style={{ color: '#ef4444', fontSize: 11 }}>Erro ao processar</span>
                          : <span style={{ color: statusColor, fontSize: 11 }}>
                              {f.created?.toLocaleString('pt-BR')} criados{f.updated ? `, ${f.updated?.toLocaleString('pt-BR')} atualizados` : ''}
                            </span>
                        }
                        <span style={{ color: 'var(--text-secondary)', fontSize: 10 }}>{expanded ? '▲' : '▼'}</span>
                      </button>
                      {expanded && (
                        <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', background: 'var(--card-bg)', fontSize: 12 }}>
                          {f.status === 'error' && f.error ? (
                            <div style={{ color: '#ef4444' }}>Erro: {f.error}</div>
                          ) : (
                            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
                              <span>Total: <strong style={{ color: 'var(--text)' }}>{f.records?.toLocaleString('pt-BR')}</strong></span>
                              <span style={{ color: '#00c853' }}>✅ {f.created?.toLocaleString('pt-BR')} criados</span>
                              <span style={{ color: '#f59e0b' }}>🔄 {f.updated?.toLocaleString('pt-BR')} atualizados</span>
                              {(f.errors ?? 0) > 0 && <span style={{ color: '#ef4444' }}>❌ {f.errors} erros</span>}
                              {(f.warnings ?? 0) > 0 && <span style={{ color: '#a855f7' }}>⚠️ {f.warnings} avisos</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => downloadJson(
                  {
                    summary: globalResults,
                    files: folderStatus.filesCompleted.map(f => ({
                      fileName: f.fileName,
                      status: f.status,
                      records: f.records,
                      created: f.created,
                      updated: f.updated,
                      errors: f.errors,
                      warnings: f.warnings,
                      error: f.error,
                      results: f.results,
                    })),
                    timestamp: new Date().toISOString(),
                  },
                  `import-folder-log-${entity}-${Date.now()}.json`
                )}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 18px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <IcDownload /> Baixar log completo (.json)
              </button>
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={() => { onSuccess?.(); onClose(); }} className="btn-primary" style={{ width: '100%', fontSize: 13 }}>
                ✓ Fechar e atualizar lista
              </button>
            </div>
          </>
        )}

        {/* ═══ SINGLE MODE ═══ */}

        {/* Step 1: JSON Editor */}
        {importMode === 'single' && step === 1 && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ cursor: 'pointer', padding: '6px 14px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <IcUpload /> {fileInfo || 'Carregar .json'}
                  <input type="file" accept=".json,application/json" onChange={handleFileLoad} style={{ display: 'none' }} />
                </label>
                <button onClick={() => setJsonText(JSON.stringify(isLeagueType ? LEAGUE_IMPORT_EXAMPLES[entity] : IMPORT_EXAMPLES[entity], null, 2))}
                  style={{ padding: '6px 14px', background: 'none', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>
                  Exemplo
                </button>
                <div style={{ marginLeft: 'auto', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                  {jsonError
                    ? <><span style={{ color: '#ef4444', fontWeight: 700 }}>✗</span><span style={{ color: '#ef4444' }}>JSON inválido</span></>
                    : parsedData
                      ? <><span style={{ color: '#00c853', fontWeight: 700 }}>✓</span><span style={{ color: '#00c853' }}>{parsedData.length} item(s)</span></>
                      : null}
                </div>
              </div>
              <textarea
                value={jsonText}
                onChange={e => setJsonText(e.target.value)}
                spellCheck={false}
                style={{
                  width: '100%', minHeight: 300, padding: '14px 16px',
                  background: 'var(--bg-surface)',
                  border: `1.5px solid ${jsonError ? '#ef4444' : (parsedData && !jsonError) ? '#00c853' : 'var(--border)'}`,
                  borderRadius: 10, color: 'var(--text)', fontSize: 13,
                  fontFamily: '"JetBrains Mono", "Fira Code", Consolas, "Courier New", monospace',
                  lineHeight: 1.6, resize: 'vertical', outline: 'none', boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
              />
              {jsonError && (
                <div style={{ fontSize: 12, color: '#ef4444', padding: '8px 12px', background: '#ef444415', borderRadius: 8, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                  <span>⚠️</span><span>{jsonError}</span>
                </div>
              )}
              {isLeagueType && LEAGUE_IMPORT_TIPS[entity] && (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-secondary)' }}>💡 Como usar:</div>
                  <ul style={{ margin: 0, padding: '0 0 0 18px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {LEAGUE_IMPORT_TIPS[entity].map((tip, i) => (
                      <li key={i} style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={onClose} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>Cancelar</button>
              <button onClick={() => setStep(2)} disabled={!parsedData || parsedData.length === 0}
                style={{ flex: 2, fontSize: 13, padding: '9px 0', background: parsedData?.length ? 'var(--accent)' : 'var(--bg-surface-2)', color: parsedData?.length ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: 8, cursor: parsedData?.length ? 'pointer' : 'not-allowed', fontWeight: 700 }}>
                Próximo →
              </button>
            </div>
          </>
        )}

        {/* Step 2: Preview — league_history */}
        {importMode === 'single' && step === 2 && entity === 'league_history' && parsedData && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                {parsedData.length} registro(s) a importar
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {['#', 'Jogador', 'Time', 'Temporada', 'Gols', 'Assists', 'Colocação', 'Campeão'].map(h => (
                        <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 11, whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.map((item, i) => {
                      const hasError = !item.player_name?.trim() || !item.team_name?.trim() || !item.season?.trim();
                      return (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border)', background: hasError ? '#ef444408' : i % 2 === 0 ? 'transparent' : 'var(--bg-surface)' }}>
                          <td style={{ padding: '8px 10px', color: 'var(--text-secondary)', fontSize: 12 }}>{i + 1}</td>
                          <td style={{ padding: '8px 10px', fontWeight: 600 }}>{item.player_name || <span style={{ color: '#ef4444' }}>?</span>}</td>
                          <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{item.team_name || '—'}</td>
                          <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{item.season || <span style={{ color: '#ef4444' }}>obrigatório</span>}</td>
                          <td style={{ padding: '8px 10px' }}>{item.goals ?? '—'}</td>
                          <td style={{ padding: '8px 10px' }}>{item.assists ?? '—'}</td>
                          <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{item.placement ?? '—'}</td>
                          <td style={{ padding: '8px 10px' }}>{item.champion ? '✅' : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setStep(1)} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>← Voltar</button>
                <button onClick={handleImport} disabled={importing}
                  style={{ flex: 2, fontSize: 13, padding: '9px 0', background: !importing ? 'var(--accent)' : 'var(--bg-surface-2)', color: !importing ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: 8, cursor: !importing ? 'pointer' : 'not-allowed', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {importing ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Importando...</> : 'Importar agora'}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Step 2: Preview — league_weekly */}
        {importMode === 'single' && step === 2 && entity === 'league_weekly' && parsedData && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{parsedData.length} semana(s) a importar</div>
              {parsedData.map((week, wi) => {
                const hasError = !week.week_label?.trim() || !Array.isArray(week.players) || week.players.length === 0;
                return (
                  <div key={wi} style={{ border: `1px solid ${hasError ? '#ef444440' : 'var(--border)'}`, borderRadius: 10, overflow: 'hidden', background: hasError ? '#ef444408' : 'transparent' }}>
                    <div style={{ padding: '10px 14px', background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 15 }}>🌟</span>
                      <span style={{ fontWeight: 700, flex: 1 }}>{week.week_label || <span style={{ color: '#ef4444' }}>week_label obrigatório</span>}</span>
                      {week.week_start && week.week_end && (
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{week.week_start} → {week.week_end}</span>
                      )}
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{(week.players?.length ?? 0)} jogador(es)</span>
                    </div>
                    {Array.isArray(week.players) && week.players.length > 0 && (
                      <div style={{ padding: '8px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {week.players.map((p, pi) => (
                          <div key={pi} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                            <span style={{ minWidth: 26, textAlign: 'center', fontWeight: 700, color: 'var(--text-secondary)' }}>{p.position}º</span>
                            <span style={{ fontWeight: 600 }}>{p.player_name || <span style={{ color: '#ef4444' }}>?</span>}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{p.team_name}</span>
                            {p.note && <span style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>· {p.note}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setStep(1)} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>← Voltar</button>
                <button onClick={handleImport} disabled={importing}
                  style={{ flex: 2, fontSize: 13, padding: '9px 0', background: !importing ? 'var(--accent)' : 'var(--bg-surface-2)', color: !importing ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: 8, cursor: !importing ? 'pointer' : 'not-allowed', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {importing ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Importando...</> : 'Importar agora'}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Step 2: Preview */}
        {importMode === 'single' && step === 2 && !isLeagueType && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                {(countsByAction.create || 0) > 0 && <span style={{ background: '#00c85320', color: '#00c853', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700 }}>🟢 {countsByAction.create} a criar</span>}
                {(countsByAction.update || 0) > 0 && <span style={{ background: '#f59e0b20', color: '#f59e0b', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700 }}>🟡 {countsByAction.update} a atualizar</span>}
                {(countsByAction.error || 0) > 0 && <span style={{ background: '#ef444420', color: '#ef4444', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700 }}>🔴 {countsByAction.error} com erro</span>}
              </div>

              {isLargeFile ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ background: 'var(--bg-surface)', borderRadius: 12, padding: '16px 20px' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--text)' }}>Resumo estatístico</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                      {[
                        { label: 'Total de registros', value: parsedData.length, color: 'var(--text)' },
                        { label: 'A criar', value: countsByAction.create || 0, color: '#00c853' },
                        { label: 'A atualizar', value: countsByAction.update || 0, color: '#f59e0b' },
                        { label: 'Com erro', value: countsByAction.error || 0, color: '#ef4444' },
                      ].map(({ label, value, color }) => (
                        <div key={label} style={{ background: 'var(--bg-surface-2)', borderRadius: 8, padding: '10px 14px' }}>
                          <div style={{ fontSize: 20, fontWeight: 800, color }}>{value.toLocaleString('pt-BR')}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{label}</div>
                        </div>
                      ))}
                    </div>
                    {parsedData.length > 500 && (
                      <div style={{ marginTop: 12, fontSize: 12, color: '#f59e0b', background: '#f59e0b15', borderRadius: 8, padding: '8px 12px' }}>
                        ⚡ Arquivo grande detectado ({parsedData.length.toLocaleString('pt-BR')} registros) — imagens não serão baixadas, URLs serão salvas diretamente.
                      </div>
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Amostra (primeiros 10 registros)</div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)' }}>
                            {['#', 'Nome', ...config.previewFields.slice(0, 3), 'Ação'].map(h => (
                              <th key={h} style={{ padding: '6px 10px', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 11, whiteSpace: 'nowrap' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {preview.slice(0, 10).map((p, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid var(--border)', background: i % 2 === 0 ? 'transparent' : 'var(--bg-surface)' }}>
                              <td style={{ padding: '6px 10px', color: 'var(--text-secondary)', fontSize: 11 }}>{p.index + 1}</td>
                              <td style={{ padding: '6px 10px', fontWeight: 600 }}>{p.item[config.nameField || 'name'] || <span style={{ color: '#ef4444' }}>?</span>}</td>
                              {config.previewFields.slice(0, 3).map(f => (
                                <td key={f} style={{ padding: '6px 10px', color: 'var(--text-secondary)' }}>{p.item[f] ?? '—'}</td>
                              ))}
                              <td style={{ padding: '6px 10px' }}>
                                {p.action === 'create' && <span style={{ background: '#00c85320', color: '#00c853', borderRadius: 12, padding: '2px 7px', fontSize: 10, fontWeight: 700 }}>🟢 Criar</span>}
                                {p.action === 'update' && <span style={{ background: '#f59e0b20', color: '#f59e0b', borderRadius: 12, padding: '2px 7px', fontSize: 10, fontWeight: 700 }}>🟡 Atualizar</span>}
                                {p.action === 'error' && <span style={{ background: '#ef444420', color: '#ef4444', borderRadius: 12, padding: '2px 7px', fontSize: 10, fontWeight: 700 }} title={p.error}>🔴 Erro</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {parsedData.length > 10 && (
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6, textAlign: 'center' }}>
                        … e mais {(parsedData.length - 10).toLocaleString('pt-BR')} registros
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        {['#', config.nameField ? 'Jogador' : 'Nome', ...config.previewFields, ...(entity === 'teams' ? ['Ligas'] : []), ...(config.hasImage !== false ? ['Imagem'] : []), 'Ação'].map(h => (
                          <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 11, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((p, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border)', background: i % 2 === 0 ? 'transparent' : 'var(--bg-surface)' }}>
                          <td style={{ padding: '8px 10px', color: 'var(--text-secondary)', fontSize: 12 }}>{p.index + 1}</td>
                          <td style={{ padding: '8px 10px', fontWeight: 600 }}>{p.item[config.nameField || 'name'] || <span style={{ color: '#ef4444' }}>?</span>}</td>
                          {config.previewFields.map(f => (
                            <td key={f} style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{p.item[f] ?? '—'}</td>
                          ))}
                          {entity === 'teams' && (
                            <td style={{ padding: '8px 10px' }}>
                              {Array.isArray(p.item.leagues) && p.item.leagues.length > 0 ? (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                                  {p.item.leagues.map((l, li) => {
                                    const found = availableLeagues.some(al => al.name?.toLowerCase().trim() === (l.league_name || '').toLowerCase().trim());
                                    return (
                                      <span key={li} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 10, background: found ? '#00c85320' : '#ef444420', color: found ? '#00c853' : '#ef4444', whiteSpace: 'nowrap' }}>
                                        {l.league_name} {(l.season || '').slice(-5)}
                                      </span>
                                    );
                                  })}
                                </div>
                              ) : <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>—</span>}
                            </td>
                          )}
                          {config.hasImage !== false && (
                            <td style={{ padding: '8px 10px' }}>
                              {p.item.image_url
                                ? <img src={p.item.image_url} alt="" width={28} height={28} style={{ borderRadius: 4, objectFit: 'contain', verticalAlign: 'middle', display: 'block' }} onError={e => (e.target.style.opacity = '0.3')} />
                                : <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>—</span>}
                            </td>
                          )}
                          <td style={{ padding: '8px 10px' }}>
                            {p.action === 'create' && <span style={{ background: '#00c85320', color: '#00c853', borderRadius: 12, padding: '2px 8px', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>🟢 Criar</span>}
                            {p.action === 'update' && <span style={{ background: '#f59e0b20', color: '#f59e0b', borderRadius: 12, padding: '2px 8px', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>🟡 Atualizar</span>}
                            {p.action === 'error' && <span style={{ background: '#ef444420', color: '#ef4444', borderRadius: 12, padding: '2px 8px', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }} title={p.error}>🔴 Erro</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {entity === 'teams' && !isLargeFile && (() => {
                let linked = 0, notFound = 0;
                preview.forEach(p => {
                  if (!Array.isArray(p.item.leagues)) return;
                  p.item.leagues.forEach(l => {
                    if (availableLeagues.some(al => al.name?.toLowerCase().trim() === (l.league_name || '').toLowerCase().trim())) linked++;
                    else notFound++;
                  });
                });
                if (linked === 0 && notFound === 0) return null;
                return (
                  <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                    {linked > 0 && <span style={{ fontSize: 11, color: '#00c853' }}>🔗 {linked} vínculo(s) de liga a processar</span>}
                    {notFound > 0 && <span style={{ fontSize: 11, color: '#ef4444' }}>⚠️ {notFound} liga(s) não encontrada(s) — serão ignoradas</span>}
                  </div>
                );
              })()}
            </div>

            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              {importing && progress && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 5 }}>
                    <span>Lote {progress.completedRecords} de {progress.totalRecords} · ETA {progress.eta}</span>
                    <span style={{ display: 'flex', gap: 10 }}>
                      <span style={{ color: '#00c853' }}>✅ {progress.created}</span>
                      <span style={{ color: '#f59e0b' }}>🔄 {progress.updated}</span>
                      {progress.errors > 0 && <span style={{ color: '#ef4444' }}>❌ {progress.errors}</span>}
                    </span>
                  </div>
                  <div style={{ height: 8, background: 'var(--bg-surface-2)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${progress.percent}%`, background: '#00c853', borderRadius: 4, transition: 'width 0.3s ease' }} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4, textAlign: 'center' }}>{progress.percent}%</div>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                {importing
                  ? <button onClick={() => { cancelledRef.current = true; }} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>Cancelar</button>
                  : <button onClick={() => setStep(1)} className="btn-secondary" style={{ flex: 1, fontSize: 13 }}>← Voltar</button>
                }
                <button onClick={handleImport} disabled={allErrors || importing}
                  style={{ flex: 2, fontSize: 13, padding: '9px 0', background: !allErrors && !importing ? 'var(--accent)' : 'var(--bg-surface-2)', color: !allErrors && !importing ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: 8, cursor: !allErrors && !importing ? 'pointer' : 'not-allowed', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {importing ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Importando...</> : 'Importar agora'}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Step 3: Result — league_history */}
        {importMode === 'single' && step === 3 && importResult && entity === 'league_history' && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
                {[
                  { label: '✅ Históricos criados',    value: importResult.summary?.created          || 0, color: '#00c853', bg: '#00c85320' },
                  { label: '🔄 Atualizados',           value: importResult.summary?.updated          || 0, color: '#f59e0b', bg: '#f59e0b20' },
                  { label: '⚡ Jogadores criados',     value: importResult.summary?.players_created  || 0, color: '#3b82f6', bg: '#3b82f620' },
                  { label: '🏟️ Times criados',        value: importResult.summary?.teams_created    || 0, color: '#8b5cf6', bg: '#8b5cf620' },
                  { label: '❌ Erros',                 value: importResult.summary?.errors           || 0, color: '#ef4444', bg: '#ef444420' },
                  { label: '⚠️ Avisos',               value: importResult.summary?.warnings         || 0, color: '#a855f7', bg: '#a855f720' },
                ].filter(({ label, value }) => value > 0 || label.includes('Erros') || label.includes('criados') && !label.includes('Jogadores') && !label.includes('Times')).map(({ label, value, color, bg }) => (
                  <div key={label} style={{ background: bg, borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
                    <div style={{ fontSize: 11, color, opacity: 0.85 }}>{label}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {(importResult.results || []).map((r, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '7px 12px', borderRadius: 8, background: r.action === 'error' ? '#ef444410' : 'var(--bg-surface)' }}>
                    <span style={{ fontSize: 15 }}>{r.action === 'created' ? '✅' : r.action === 'updated' ? '🔄' : '❌'}</span>
                    <span style={{ fontWeight: 600, flex: 1 }}>
                      {r.player_action === 'player_created' && (
                        <span style={{ color: '#3b82f6', fontSize: 13, marginRight: 4 }} title="Criado automaticamente">⚡</span>
                      )}
                      {r.player_name || '?'}
                      {r.team_name && <span style={{ fontWeight: 400, color: 'var(--text-secondary)', fontSize: 12 }}> ({r.team_name})</span>}
                      {' — '}
                      <span style={{ color: r.action === 'created' ? '#00c853' : r.action === 'updated' ? '#f59e0b' : '#ef4444', fontSize: 12 }}>
                        {r.action === 'created' ? 'histórico criado' : r.action === 'updated' ? 'atualizado' : r.error}
                      </span>
                    </span>
                    {(r.action === 'created' || r.action === 'updated') && (
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {r.goals ?? 0}⚽ {r.assists ?? 0}🅰️ S:{r.season}
                      </span>
                    )}
                    {r.warning && <span style={{ fontSize: 11, color: '#a855f7' }} title={r.warning}>⚠️</span>}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={() => { onSuccess?.(); onClose(); }} className="btn-primary" style={{ width: '100%', fontSize: 13 }}>
                ✓ Fechar e atualizar
              </button>
            </div>
          </>
        )}

        {/* Step 3: Result — league_weekly */}
        {importMode === 'single' && step === 3 && importResult && entity === 'league_weekly' && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
                {[
                  { label: '✅ Semanas criadas',   value: importResult.summary?.weeks_created   || 0, color: '#00c853', bg: '#00c85320' },
                  { label: '🔄 Atualizadas',       value: importResult.summary?.weeks_updated   || 0, color: '#f59e0b', bg: '#f59e0b20' },
                  { label: '⚡ Jogadores criados', value: importResult.summary?.players_created || 0, color: '#3b82f6', bg: '#3b82f620' },
                  { label: '🏟️ Times criados',    value: importResult.summary?.teams_created   || 0, color: '#8b5cf6', bg: '#8b5cf620' },
                  { label: '❌ Erros',             value: importResult.summary?.errors          || 0, color: '#ef4444', bg: '#ef444420' },
                ].filter(({ value, label }) => value > 0 || label.includes('Erros')).map(({ label, value, color, bg }) => (
                  <div key={label} style={{ background: bg, borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
                    <div style={{ fontSize: 11, color, opacity: 0.85 }}>{label}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(importResult.results || []).map((week, wi) => (
                  <div key={wi} style={{ border: `1px solid ${week.action === 'error' ? '#ef444440' : 'var(--border)'}`, borderRadius: 10, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', background: 'var(--bg-surface)', fontSize: 13 }}>
                      <span style={{ fontSize: 15 }}>{week.action === 'created' ? '✅' : week.action === 'updated' ? '🔄' : '❌'}</span>
                      <span style={{ fontWeight: 700, flex: 1 }}>{week.week_label || '—'}</span>
                      <span style={{ fontSize: 12, color: week.action === 'created' ? '#00c853' : week.action === 'updated' ? '#f59e0b' : '#ef4444' }}>
                        {week.action === 'created' ? 'criada' : week.action === 'updated' ? 'atualizada' : week.error}
                      </span>
                      {Array.isArray(week.players) && (
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{week.players.filter(p => p.action !== 'error').length}/{week.players.length} jogadores</span>
                      )}
                    </div>
                    {Array.isArray(week.players) && week.players.length > 0 && (
                      <div style={{ padding: '8px 14px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {week.players.map((p, pi) => (
                          <div key={pi} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
                            <span>{p.action === 'error' ? '❌' : '✅'}</span>
                            {p.player_action === 'player_created' && (
                              <span style={{ color: '#3b82f6', fontSize: 13 }} title="Criado automaticamente">⚡</span>
                            )}
                            <span style={{ fontWeight: 600 }}>{p.player_name || '?'}</span>
                            {p.team_name && <span style={{ color: 'var(--text-secondary)' }}>{p.team_name}</span>}
                            {p.position && <span style={{ color: 'var(--text-secondary)' }}>· #{p.position}</span>}
                            {p.action === 'error' && <span style={{ color: '#ef4444' }}>— {p.error}</span>}
                            {p.warning && <span style={{ color: '#a855f7' }} title={p.warning}>⚠️</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={() => { onSuccess?.(); onClose(); }} className="btn-primary" style={{ width: '100%', fontSize: 13 }}>
                ✓ Fechar e atualizar
              </button>
            </div>
          </>
        )}

        {/* Step 3: Result */}
        {importMode === 'single' && step === 3 && importResult && !isLeagueType && (
          <>
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
              <div style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                {[
                  { label: 'Criados',     value: importResult.summary?.created  || 0, color: '#00c853', bg: '#00c85320' },
                  { label: 'Atualizados', value: importResult.summary?.updated  || 0, color: '#f59e0b', bg: '#f59e0b20' },
                  { label: 'Erros',       value: importResult.summary?.errors   || 0, color: '#ef4444', bg: '#ef444420' },
                  { label: 'Avisos',      value: importResult.summary?.warnings || 0, color: '#a855f7', bg: '#a855f720' },
                ].map(({ label, value, color, bg }) => (
                  <div key={label} style={{ background: bg, borderRadius: 12, padding: '14px 16px', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 800, color }}>{value.toLocaleString('pt-BR')}</div>
                    <div style={{ fontSize: 12, color, opacity: 0.85, marginTop: 2 }}>{label}</div>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center' }}>
                Total processado: <strong style={{ color: 'var(--text)' }}>{(importResult.summary?.total || 0).toLocaleString('pt-BR')}</strong> registros
              </div>

              <button
                onClick={() => downloadJson(
                  { summary: importResult.summary, results: importResult.results, timestamp: new Date().toISOString() },
                  `import-log-${entity}-${Date.now()}.json`
                )}
                style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <IcDownload /> Baixar log detalhado (.json)
              </button>
            </div>

            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <button onClick={() => { onSuccess?.(); onClose(); }} className="btn-primary" style={{ width: '100%', fontSize: 13 }}>
                ✓ Fechar e atualizar lista
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
