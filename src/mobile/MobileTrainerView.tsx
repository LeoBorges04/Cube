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
import { StageKey } from '../cube/types';
import { CASES_BY_STAGE } from '../data';
import { CaseDiagramSVG } from '../components/CaseDiagramSVG';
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
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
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

  const pool = useMemo(() => {
    let list = activeStages.flatMap((s) => CASES_BY_STAGE[s]);
    if (onlyUnmastered) {
      const pending = list.filter((c) => !ctrl.masteredIds.has(c.id));
      if (pending.length > 0) list = pending;
    }
    return list;
  }, [activeStages, onlyUnmastered, ctrl.masteredIds]);

  const drawNextCase = (markSuccess?: boolean) => {
    if (pool.length === 0) return;
    if (markSuccess !== undefined) {
      setStreak((s) => (markSuccess ? s + 1 : 0));
    }
    const candidates = pool.length > 1 ? pool.filter((c) => c.id !== ctrl.selectedCase.id) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setRevealed(false);
    setTimerRunning(false);
    setElapsedMs(0);
    ctrl.loadCaseIntoCube(picked, 0, false, ctrl.randomAufEnabled);
  };

  const toggleStage = (s: StageKey) => {
    setEnabledStages((prev) => {
      const next = { ...prev, [s]: !prev[s] };
      if (!next.F2L && !next.OLL && !next.PLL) return prev;
      return next;
    });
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
              onClick={() => drawNextCase(false)}
            >
              <RotateCw size={15} />
              Revisar
            </button>
            <button
              type="button"
              className="btn-success"
              onClick={() => {
                if (!isMastered) ctrl.toggleMastered(ctrl.selectedCase.id);
                drawNextCase(true);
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
          <label className="m-toggle-row">
            <span>Apenas casos pendentes</span>
            <input
              type="checkbox"
              checked={onlyUnmastered}
              onChange={(e) => setOnlyUnmastered(e.target.checked)}
            />
          </label>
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
