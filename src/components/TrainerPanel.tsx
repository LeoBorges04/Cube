import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Play, RotateCw, Shuffle, Timer } from 'lucide-react';
import { CFOPCase, StageKey } from '../cube/types';
import { CASES_BY_STAGE } from '../data';
import { CaseDiagramSVG } from './CaseDiagramSVG';

export type AufMove = '' | 'U' | "U'" | 'U2';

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
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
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

  const pool = useMemo(() => {
    const stages = (['F2L', 'OLL', 'PLL'] as StageKey[]).filter((s) => enabledStages[s]);
    let list = stages.flatMap((s) => CASES_BY_STAGE[s]);
    if (onlyUnmastered) {
      const pending = list.filter((c) => !masteredIds.has(c.id));
      if (pending.length > 0) list = pending;
    }
    return list;
  }, [enabledStages, onlyUnmastered, masteredIds]);

  const drawNextCase = (markSuccess?: boolean) => {
    if (pool.length === 0) return;
    if (markSuccess !== undefined) {
      setSessionCount((n) => n + 1);
      setStreak((s) => (markSuccess ? s + 1 : 0));
    }
    const candidates = pool.length > 1 ? pool.filter((c) => c.id !== currentCase.id) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setRevealed(false);
    setTimerRunning(false);
    setElapsedMs(0);
    onLoadCase(picked, randomAufEnabled);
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

  const formatTime = (ms: number) => {
    const secs = ms / 1000;
    return `${secs.toFixed(2)}s`;
  };

  const isMastered = masteredIds.has(currentCase.id);

  return (
    <div className="trainer-panel">
      <div className="panel-section">
        <div className="panel-title-row">
          <h3>Configuração do Treino</h3>
          <span className="pill-badge">{pool.length} casos no sorteio</span>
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

        <label className="checkbox-row">
          <input
            id="trainer-unmastered-only"
            name="onlyUnmastered"
            type="checkbox"
            checked={onlyUnmastered}
            onChange={(e) => setOnlyUnmastered(e.target.checked)}
          />
          <span>Priorizar apenas casos ainda não dominados</span>
        </label>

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
          <span>Reconhecimento com AUF aleatório (U / U&apos; / U2)</span>
        </label>

        <div className="trainer-stats">
          <div className="stat-box">
            <span className="stat-label">Praticados</span>
            <strong className="stat-val">{sessionCount}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">Sequência</span>
            <strong className="stat-val">{streak}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">Dominados</span>
            <strong className="stat-val">{masteredIds.size}/119</strong>
          </div>
        </div>
      </div>

      <div className="panel-section trainer-card">
        <div className="panel-title-row">
          <div className="toolbar-group">
            <span className={`stage-badge stage-${currentCase.stage.toLowerCase()}`}>
              {currentCase.stage}
            </span>
            {randomAufEnabled && <span className="auf-active-badge">AUF Aleatório</span>}
          </div>
          <button
            type="button"
            className={`btn-timer ${timerRunning ? 'running' : ''}`}
            onClick={toggleTimer}
          >
            <Timer size={15} />
            <span className="mono">{formatTime(elapsedMs)}</span>
          </button>
        </div>

        <p className="trainer-prompt">
          {randomAufEnabled
            ? 'Reconheça o caso no cubo 3D mesmo rotacionado em U e identifique o pré-AUF antes de revelar!'
            : 'Reconheça o caso no cubo 3D acima. Tente lembrar o algoritmo antes de revelar!'}
        </p>

        {!revealed ? (
          <div className="trainer-hidden-box">
            <button
              type="button"
              className="btn-primary full-width"
              onClick={() => {
                setTimerRunning(false);
                setRevealed(true);
              }}
            >
              <Eye size={16} />
              Revelar Caso e Algoritmo
            </button>
          </div>
        ) : (
          <div className="trainer-revealed">
            <div className="revealed-header">
              <CaseDiagramSVG cfopCase={currentCase} size={64} />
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
                  <strong className="mono">{preAuf || 'Nenhum'}</strong>
                </div>
                {currentCase.stage === 'PLL' && (
                  <div className="auf-pill">
                    <span className="auf-label">Pós-AUF:</span>
                    <strong className="mono">{postAuf || 'Nenhum'}</strong>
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
                <Play size={15} />
                Animar Solução no 3D
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRevealed(false)}
              >
                <EyeOff size={15} />
                Ocultar
              </button>
            </div>
          </div>
        )}

        <div className="trainer-nav-actions">
          <button
            type="button"
            className="btn-success"
            onClick={() => {
              if (!isMastered) onToggleMastered(currentCase.id);
              drawNextCase(true);
            }}
          >
            <CheckCircle2 size={16} />
            Acertei / Dominei
          </button>
          <button
            type="button"
            className="btn-warning"
            onClick={() => drawNextCase(false)}
          >
            <RotateCw size={16} />
            Revisar Depois
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => drawNextCase()}
            title="Sortear outro caso"
          >
            <Shuffle size={16} />
            Sortear
          </button>
        </div>
      </div>
    </div>
  );
};

