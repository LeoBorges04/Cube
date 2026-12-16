import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Play,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import { CubeController } from '../hooks/useCubeController';
import { CFOPCase, StageKey } from '../cube/types';
import { CASES_BY_STAGE } from '../data';
import { CaseDiagramSVG } from '../components/CaseDiagramSVG';
import { TrainerMasteryFilter } from '../components/TrainerPanel';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileTrainerViewProps {
  ctrl: CubeController;
}

export const MobileTrainerView: React.FC<MobileTrainerViewProps> = ({ ctrl }) => {
  const [enabledStages, setEnabledStages] = useState<Record<StageKey, boolean>>({
    F2L: true,
    OLL: true,
    PLL: true,
  });
  const [masteryFilter, setMasteryFilter] = useState<TrainerMasteryFilter>('ALL');
  const [configOpen, setConfigOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [streak, setStreak] = useState(0);

  // Stopwatch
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

  const activeStages = useMemo(
    () => (['F2L', 'OLL', 'PLL'] as StageKey[]).filter((s) => enabledStages[s]),
    [enabledStages]
  );

  const stageCases = useMemo(
    () => activeStages.flatMap((s) => CASES_BY_STAGE[s]),
    [activeStages]
  );

  const masteredCount = useMemo(
    () => stageCases.filter((c) => ctrl.masteredIds.has(c.id)).length,
    [stageCases, ctrl.masteredIds]
  );

  const pendingCount = stageCases.length - masteredCount;

  const filterCasesByMastery = (stages: StageKey[], filter: TrainerMasteryFilter): CFOPCase[] => {
    const list = stages.flatMap((s) => CASES_BY_STAGE[s]);
    if (filter === 'PENDING') return list.filter((c) => !ctrl.masteredIds.has(c.id));
    if (filter === 'MASTERED') return list.filter((c) => ctrl.masteredIds.has(c.id));
    return list;
  };

  const pool = useMemo(() => {
    if (masteryFilter === 'PENDING') return stageCases.filter((c) => !ctrl.masteredIds.has(c.id));
    if (masteryFilter === 'MASTERED') return stageCases.filter((c) => ctrl.masteredIds.has(c.id));
    return stageCases;
  }, [stageCases, masteryFilter, ctrl.masteredIds]);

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
    ctrl.loadCaseIntoCube(picked, 0, false, ctrl.randomAufEnabled);
  };

  const drawNextCase = (markSuccess?: boolean, newlyMasteredId?: string) => {
    if (pool.length === 0) return;
    const effectivePool =
      masteryFilter === 'PENDING' && newlyMasteredId
        ? pool.filter((c) => c.id !== newlyMasteredId)
        : pool;
    if (markSuccess !== undefined) {
      setStreak((s) => (markSuccess ? s + 1 : 0));
    }
    if (effectivePool.length === 0) {
      setRevealed(false);
      setTimerRunning(false);
      setElapsedMs(0);
      return;
    }
    loadRandomFromPool(effectivePool, ctrl.selectedCase.id);
  };

  const handleMasteryFilterChange = (nextFilter: TrainerMasteryFilter) => {
    setMasteryFilter(nextFilter);
    const nextPool = filterCasesByMastery(activeStages, nextFilter);
    if (nextPool.length > 0 && !nextPool.some((c) => c.id === ctrl.selectedCase.id)) {
      loadRandomFromPool(nextPool);
    }
  };

  const toggleStage = (s: StageKey) => {
    const next = { ...enabledStages, [s]: !enabledStages[s] };
    if (!next.F2L && !next.OLL && !next.PLL) return;
    setEnabledStages(next);
    const nextStages = (['F2L', 'OLL', 'PLL'] as StageKey[]).filter((k) => next[k]);
    const nextPool = filterCasesByMastery(nextStages, masteryFilter);
    if (nextPool.length > 0 && !nextPool.some((c) => c.id === ctrl.selectedCase.id)) {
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

  const isMastered = ctrl.masteredIds.has(ctrl.selectedCase.id);
  const emptyPoolMessage =
    masteryFilter === 'MASTERED'
      ? 'Nenhum caso dominado nas etapas selecionadas. Marque casos no Catálogo ou altere o filtro.'
      : masteryFilter === 'PENDING'
        ? 'Todos os casos das etapas selecionadas já estão dominados!'
        : 'Nenhum caso disponível para o filtro atual.';

  return (
    <div className="m-dock-content">
      {/* Compact Status & Filter Strip */}
      <div className="m-trainer-bar">
        <button
          type="button"
          className="m-trainer-filter-pill"
          onClick={() => setConfigOpen(true)}
        >
          <SlidersHorizontal size={13} />
          <span>{activeStages.join('·')}</span>
          {masteryFilter === 'PENDING' && <span className="m-mini-tag is-pending">Pend.</span>}
          {masteryFilter === 'MASTERED' && <span className="m-mini-tag is-mastered">Dom.</span>}
          {ctrl.randomAufEnabled && <span className="m-mini-tag">AUF</span>}
          <small>({pool.length})</small>
        </button>

        <div className="m-trainer-right">
          <span className="m-streak-pill">🔥 {streak}</span>
          <button
            type="button"
            className={`btn-timer ${timerRunning ? 'running' : ''}`}
            onClick={toggleTimer}
          >
            <Timer size={13} />
            <span className="mono">{(elapsedMs / 1000).toFixed(2)}s</span>
          </button>
        </div>
      </div>

      {pool.length === 0 && (
        <div className="m-trainer-empty-banner">{emptyPoolMessage}</div>
      )}

      {/* Flashcard Interaction Area */}
      {!revealed ? (
        <div className="m-trainer-hidden-actions">
          <button
            type="button"
            className="btn-primary m-big-btn"
            onClick={() => {
              setTimerRunning(false);
              setRevealed(true);
            }}
          >
            <Eye size={18} />
            Revelar Algoritmo
          </button>
          <button
            type="button"
            className="m-ctrl-btn square-lg"
            disabled={pool.length === 0}
            onClick={() => drawNextCase()}
            aria-label="Sortear outro caso"
          >
            <Shuffle size={18} />
          </button>
        </div>
      ) : (
        <div className="m-trainer-revealed">
          <div className="m-revealed-top">
            <CaseDiagramSVG cfopCase={ctrl.selectedCase} size={46} />
            <div className="m-revealed-meta">
              <div className="m-revealed-title-row">
                <strong>
                  {ctrl.selectedCase.code} · {ctrl.selectedCase.name}
                </strong>
                {(ctrl.randomAufEnabled || ctrl.trainerPostAuf) && (
                  <span className="m-mini-tag mono">
                    {ctrl.trainerPreAuf ? `Pré ${ctrl.trainerPreAuf}` : 'Sem AUF'}
                    {ctrl.selectedCase.stage === 'PLL' && ctrl.trainerPostAuf
                      ? ` / Pós ${ctrl.trainerPostAuf}`
                      : ''}
                  </span>
                )}
              </div>
              <code className="m-revealed-alg mono">{ctrl.selectedCase.algorithms[0].notation}</code>
            </div>
            <button
              type="button"
              className="m-mini-play-btn"
              onClick={() => ctrl.startPlayback(true)}
              disabled={ctrl.isPlaying}
              aria-label="Animar solução no 3D"
            >
              <Play size={14} />
            </button>
          </div>

          <div className="m-trainer-rate-row">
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
              className="btn-success"
              disabled={pool.length === 0}
              onClick={() => {
                if (!isMastered) {
                  ctrl.toggleMastered(ctrl.selectedCase.id);
                  drawNextCase(true, ctrl.selectedCase.id);
                } else {
                  drawNextCase(true);
                }
              }}
            >
              <CheckCircle2 size={15} />
              Dominei
            </button>
          </div>
        </div>
      )}

      {/* Bottom Sheet: Trainer Filters */}
      <MobileBottomSheet
        open={configOpen}
        title="Configurar Treino"
        subtitle={`${pool.length} casos ativos`}
        onClose={() => setConfigOpen(false)}
      >
        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Etapas incluídas</span>
          </div>
          <div className="trainer-stage-toggles">
            {(['F2L', 'OLL', 'PLL'] as StageKey[]).map((s) => (
              <button
                key={s}
                type="button"
                className={`chip-toggle stage-${s.toLowerCase()} ${enabledStages[s] ? 'active' : ''}`}
                onClick={() => toggleStage(s)}
              >
                {s} ({CASES_BY_STAGE[s].length})
              </button>
            ))}
          </div>
        </div>

        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Domínio dos casos</span>
          </div>
          <div
            className="m-trainer-mastery-toggles"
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
          {pool.length === 0 && <p className="m-trainer-empty-hint">{emptyPoolMessage}</p>}
        </div>

        <div className="m-sheet-section">
          <label className="m-toggle-row">
            <span>AUF aleatório (U / U&apos; / U2)</span>
            <input
              type="checkbox"
              checked={ctrl.randomAufEnabled}
              onChange={(e) => {
                const checked = e.target.checked;
                setRevealed(false);
                ctrl.setRandomAufEnabled(checked);
                ctrl.loadCaseIntoCube(ctrl.selectedCase, 0, false, checked);
              }}
            />
          </label>
        </div>
      </MobileBottomSheet>
    </div>
  );
};
