import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Play,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import { CFOPCase, StageKey } from '../cube/types';
import { CASES_BY_STAGE } from '../data';
import { CaseDiagramSVG } from './CaseDiagramSVG';

export type AufMove = '' | 'U' | "U'" | 'U2';
export type TrainerMasteryFilter = 'ALL' | 'PENDING' | 'MASTERED';

interface TrainerPanelProps {
  currentCase: CFOPCase;
  masteredIds: Set<string>;
  randomAufEnabled: boolean;
  preAuf: AufMove;
  postAuf: string;
  onToggleRandomAuf: (enabled: boolean) => void;
  onLoadCase: (cfopCase: CFOPCase, useRandomAuf?: boolean) => void;
  onPlaySolution: () => void;
  onToggleMastered: (caseId: string) => void;
  isPlaying: boolean;
}

export const TrainerPanel: React.FC<TrainerPanelProps> = ({
  currentCase,
  masteredIds,
  randomAufEnabled,
  preAuf,
  postAuf,
  onToggleRandomAuf,
  onLoadCase,
  onPlaySolution,
  onToggleMastered,
  isPlaying,
}) => {
  const [enabledStages, setEnabledStages] = useState<Record<StageKey, boolean>>({
    F2L: true,
    OLL: true,
    PLL: true,
  });
  const [masteryFilter, setMasteryFilter] = useState<TrainerMasteryFilter>('ALL');
  const [showConfig, setShowConfig] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [streak, setStreak] = useState(0);

  // Stopwatch state
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!timerRunning) return;
    let raf = 0;
    const tick = () => {
      setElapsedMs(performance.now() - startRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [timerRunning]);

  const activeStageList = useMemo(
    () => (['F2L', 'OLL', 'PLL'] as StageKey[]).filter((s) => enabledStages[s]),
    [enabledStages]
  );

  const stageCases = useMemo(
    () => activeStageList.flatMap((s) => CASES_BY_STAGE[s]),
    [activeStageList]
  );

  const masteredCount = useMemo(
    () => stageCases.filter((c) => masteredIds.has(c.id)).length,
    [stageCases, masteredIds]
  );

  const pendingCount = stageCases.length - masteredCount;

  const filterCasesByMastery = (stages: StageKey[], filter: TrainerMasteryFilter): CFOPCase[] => {
    const list = stages.flatMap((s) => CASES_BY_STAGE[s]);
    if (filter === 'PENDING') return list.filter((c) => !masteredIds.has(c.id));
    if (filter === 'MASTERED') return list.filter((c) => masteredIds.has(c.id));
    return list;
  };

  const pool = useMemo(() => {
    if (masteryFilter === 'PENDING') return stageCases.filter((c) => !masteredIds.has(c.id));
    if (masteryFilter === 'MASTERED') return stageCases.filter((c) => masteredIds.has(c.id));
    return stageCases;
  }, [stageCases, masteryFilter, masteredIds]);

  const loadRandomFromPool = (targetPool: CFOPCase[], excludeCaseId?: string) => {
    if (targetPool.length === 0) return;
    const candidates =
      excludeCaseId && targetPool.length > 1
        ? targetPool.filter((c) => c.id !== excludeCaseId)
        : targetPool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setRevealed(false);
    setTimerRunning(false);
    setElapsedMs(0);
    onLoadCase(picked, randomAufEnabled);
  };

  const drawNextCase = (markSuccess?: boolean, newlyMasteredId?: string) => {
    if (pool.length === 0) return;
    const effectivePool =
      masteryFilter === 'PENDING' && newlyMasteredId
        ? pool.filter((c) => c.id !== newlyMasteredId)
        : pool;
    if (markSuccess !== undefined) {
      setSessionCount((n) => n + 1);
      setStreak((s) => (markSuccess ? s + 1 : 0));
    }
    if (effectivePool.length === 0) {
      setRevealed(false);
      setTimerRunning(false);
      setElapsedMs(0);
      return;
    }
    loadRandomFromPool(effectivePool, currentCase.id);
  };

  const handleMasteryFilterChange = (nextFilter: TrainerMasteryFilter) => {
    setMasteryFilter(nextFilter);
    const nextPool = filterCasesByMastery(activeStageList, nextFilter);
    if (nextPool.length > 0 && !nextPool.some((c) => c.id === currentCase.id)) {
      loadRandomFromPool(nextPool);
    }
  };

  const toggleStage = (s: StageKey) => {
    const next = { ...enabledStages, [s]: !enabledStages[s] };
    if (!next.F2L && !next.OLL && !next.PLL) return;
    setEnabledStages(next);
    const nextStages = (['F2L', 'OLL', 'PLL'] as StageKey[]).filter((k) => next[k]);
    const nextPool = filterCasesByMastery(nextStages, masteryFilter);
    if (nextPool.length > 0 && !nextPool.some((c) => c.id === currentCase.id)) {
      loadRandomFromPool(nextPool);
    }
  };

  const toggleTimer = () => {
    if (timerRunning) {
      setTimerRunning(false);
    } else {
      startRef.current = performance.now();
      setElapsedMs(0);
      setTimerRunning(true);
    }
  };

  const formatTime = (ms: number) => `${(ms / 1000).toFixed(2)}s`;
  const isMastered = masteredIds.has(currentCase.id);
  const emptyPoolMessage =
    masteryFilter === 'MASTERED'
      ? 'Nenhum caso dominado nas etapas selecionadas. Marque casos no Catálogo ou altere o filtro.'
      : masteryFilter === 'PENDING'
        ? 'Todos os casos das etapas selecionadas já estão dominados!'
        : 'Nenhum caso disponível para o filtro atual.';

  return (
    <div className="trainer-panel">
      {/* Compact Collapsible Config Bar */}
      <div className="panel-section compact-section">
        <button
          type="button"
          className="accordion-trigger"
          onClick={() => setShowConfig((v) => !v)}
        >
          <div className="accordion-left">
            <SlidersHorizontal size={14} className="muted-icon" />
            <span className="accordion-title">
              {activeStageList.join(' · ')}
              {masteryFilter === 'PENDING'
                ? ' · Pendentes'
                : masteryFilter === 'MASTERED'
                  ? ' · Dominados'
                  : ''}
              {randomAufEnabled ? ' · AUF' : ''}
            </span>
            <span className="pill-badge">{pool.length}</span>
          </div>
          {showConfig ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showConfig && (
          <div className="accordion-body">
            <div className="trainer-stage-toggles">
              {(['F2L', 'OLL', 'PLL'] as StageKey[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`chip-toggle stage-${s.toLowerCase()} ${enabledStages[s] ? 'active' : ''}`}
                  onClick={() => toggleStage(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            <div
              className="trainer-mastery-toggles"
              role="group"
              aria-label="Filtrar casos por domínio"
            >
              <button
                type="button"
                className={`chip-toggle mastery-chip mastery-all ${masteryFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => handleMasteryFilterChange('ALL')}
              >
                <span>Todos</span>
                <span className="chip-count">{stageCases.length}</span>
              </button>
              <button
                type="button"
                className={`chip-toggle mastery-chip mastery-pending ${masteryFilter === 'PENDING' ? 'active' : ''}`}
                onClick={() => handleMasteryFilterChange('PENDING')}
              >
                <span>Pendentes</span>
                <span className="chip-count">{pendingCount}</span>
              </button>
              <button
                type="button"
                className={`chip-toggle mastery-chip mastery-mastered ${masteryFilter === 'MASTERED' ? 'active' : ''}`}
                onClick={() => handleMasteryFilterChange('MASTERED')}
              >
                <span>Dominados</span>
                <span className="chip-count">{masteredCount}</span>
              </button>
            </div>

            <label className="checkbox-row">
              <input
                id="trainer-random-auf"
                name="randomAuf"
                type="checkbox"
                checked={randomAufEnabled}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setRevealed(false);
                  onToggleRandomAuf(checked);
                }}
              />
              <span>AUF aleatório (U / U&apos; / U2)</span>
            </label>
          </div>
        )}
      </div>

      {/* Focused Flashcard */}
      <div className="panel-section trainer-card">
        <div className="panel-title-row">
          <div className="toolbar-group">
            <span className={`stage-badge stage-${currentCase.stage.toLowerCase()}`}>
              {currentCase.stage}
            </span>
            {randomAufEnabled && <span className="auf-active-badge">AUF</span>}
          </div>

          <div className="trainer-inline-meta">
            <span className="meta-stat" title="Sequência atual">
              🔥 {streak}
            </span>
            <span className="meta-stat" title="Casos praticados na sessão">
              {sessionCount} feitos
            </span>
            <button
              type="button"
              className={`btn-timer ${timerRunning ? 'running' : ''}`}
              onClick={toggleTimer}
              title="Cronômetro de reconhecimento"
            >
              <Timer size={14} />
              <span className="mono">{formatTime(elapsedMs)}</span>
            </button>
          </div>
        </div>

        {!revealed ? (
          <div className="trainer-hidden-box">
            <p className="trainer-prompt">
              {randomAufEnabled
                ? 'Identifique o caso e o pré-AUF no cubo 3D.'
                : 'Reconheça o caso no cubo 3D antes de revelar.'}
            </p>
            <button
              type="button"
              className="btn-primary full-width"
              onClick={() => {
                setTimerRunning(false);
                setRevealed(true);
              }}
            >
              <Eye size={16} />
              Revelar Algoritmo
            </button>
          </div>
        ) : (
          <div className="trainer-revealed">
            <div className="revealed-header">
              <CaseDiagramSVG cfopCase={currentCase} size={56} />
              <div>
                <h4>
                  {currentCase.code} — {currentCase.name}
                </h4>
                <p className="muted-text">{currentCase.category}</p>
              </div>
            </div>

            {(randomAufEnabled || postAuf) && (
              <div className="auf-info-row">
                <div className="auf-pill">
                  <span className="auf-label">Pré-AUF:</span>
                  <strong className="mono">{preAuf || '—'}</strong>
                </div>
                {currentCase.stage === 'PLL' && (
                  <div className="auf-pill">
                    <span className="auf-label">Pós-AUF:</span>
                    <strong className="mono">{postAuf || '—'}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="revealed-algs">
              {currentCase.algorithms.map((alg, idx) => (
                <div key={idx} className={`alg-line ${alg.isMain ? 'is-main' : ''}`}>
                  <span className="alg-tag">{alg.isMain ? 'Principal' : `Alt ${idx}`}</span>
                  <code className="mono">{alg.notation}</code>
                </div>
              ))}
            </div>

            <div className="trainer-reveal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={onPlaySolution}
                disabled={isPlaying}
              >
                <Play size={14} />
                Animar no 3D
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRevealed(false)}
              >
                <EyeOff size={14} />
                Ocultar
              </button>
            </div>
          </div>
        )}

        {pool.length === 0 && (
          <div className="trainer-empty-notice">{emptyPoolMessage}</div>
        )}

        <div className="trainer-nav-actions">
          <button
            type="button"
            className="btn-success"
            disabled={pool.length === 0}
            onClick={() => {
              if (!isMastered) {
                onToggleMastered(currentCase.id);
                drawNextCase(true, currentCase.id);
              } else {
                drawNextCase(true);
              }
            }}
          >
            <CheckCircle2 size={15} />
            Dominei
          </button>
          <button
            type="button"
            className="btn-warning"
            disabled={pool.length === 0}
            onClick={() => drawNextCase(false)}
          >
            <RotateCw size={15} />
            Revisar
          </button>
          <button
            type="button"
            className="btn-secondary icon-only-btn"
            disabled={pool.length === 0}
            onClick={() => drawNextCase()}
            title="Sortear outro caso"
            aria-label="Sortear outro caso"
          >
            <Shuffle size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
