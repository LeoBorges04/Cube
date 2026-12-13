import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  StepBack,
  StepForward,
} from 'lucide-react';
import { CubeController } from '../hooks/useCubeController';
import { validateAlgorithm } from '../cube/notation';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileSolveViewProps {
  ctrl: CubeController;
}

export const MobileSolveView: React.FC<MobileSolveViewProps> = ({ ctrl }) => {
  const [scrambleSheetOpen, setScrambleSheetOpen] = useState(false);
  const [customScramble, setCustomScramble] = useState('');
  const [copied, setCopied] = useState(false);

  const solve = ctrl.cfopSolveResult;
  const customValidation = useMemo(() => validateAlgorithm(customScramble), [customScramble]);

  if (!solve) return null;

  const activeStage =
    solve.stages.find(
      (st) =>
        st.steps.length > 0 &&
        ctrl.stepIndex >= st.startStepIndex &&
        ctrl.stepIndex < st.endStepIndex
    ) ?? solve.stages[solve.stages.length - 1];

  const handleCopyScramble = () => {
    navigator.clipboard?.writeText(solve.scramble);
    setCopied(true);
    setTimeout(() => setCopied(false), 1300);
  };

  const handleApplyCustom = () => {
    if (!customValidation.valid || customValidation.steps.length === 0) return;
    ctrl.loadCfopScramble(customScramble.trim());
    setCustomScramble('');
    setScrambleSheetOpen(false);
  };

  return (
    <div className="m-dock-content">
      {/* Horizontal Stage Stepper Pills */}
      <div className="m-stage-stepper" role="tablist" aria-label="Etapas CFOP">
        {solve.stages.map((st) => {
          const isSolvePhase = ctrl.cfopPhase === 'solve';
          const isDone =
            isSolvePhase &&
            (st.steps.length === 0
              ? ctrl.stepIndex >= st.startStepIndex
              : ctrl.stepIndex >= st.endStepIndex);
          const isCurrent =
            isSolvePhase &&
            st.steps.length > 0 &&
            ctrl.stepIndex >= st.startStepIndex &&
            ctrl.stepIndex < st.endStepIndex;

          return (
            <button
              key={st.id}
              type="button"
              className={`m-stepper-pill ${isCurrent ? 'is-current' : ''} ${
                isDone ? 'is-done' : ''
              }`}
              onClick={() => ctrl.handleJumpToCfopStep(st.startStepIndex)}
            >
              {isDone && <CheckCircle2 size={12} />}
              <span>{st.title.replace('F2L Par ', 'P')}</span>
            </button>
          );
        })}
      </div>

      {/* Active Stage Focus Card */}
      {ctrl.cfopPhase === 'scramble' ? (
        <div className="m-solve-stage-card">
          <div className="m-solve-stage-top">
            <span className="cfop-stage-tag tag-cross">SETUP</span>
            <strong className="m-solve-stage-title">Aplicando Scramble WCA</strong>
            <span className="m-step-badge mono">
              {ctrl.stepIndex}/{ctrl.steps.length}
            </span>
          </div>
          <div className="m-solve-stage-bottom">
            <code className="m-solve-alg mono">{solve.scramble}</code>
            <button
              type="button"
              className="btn-ghost small"
              onClick={ctrl.handleGoToCfopScrambled}
            >
              Ir para Solve
            </button>
          </div>
        </div>
      ) : (
        activeStage && (
          <div className="m-solve-stage-card">
            <div className="m-solve-stage-top">
              <span className={`cfop-stage-tag tag-${activeStage.stage.toLowerCase()}`}>
                {activeStage.stage}
              </span>
              <strong className="m-solve-stage-title">{activeStage.title}</strong>
              <span className="m-step-badge mono">
                {ctrl.stepIndex}/{ctrl.steps.length}
              </span>
            </div>
            <div className="m-solve-stage-bottom">
              <code className="m-solve-alg mono">
                {activeStage.notation || 'Skip automático'}
              </code>
              {activeStage.steps.length > 0 && (
                <button
                  type="button"
                  className="m-mini-play-btn"
                  onClick={() => ctrl.handlePlayCfopStage(activeStage)}
                  aria-label={`Animar etapa ${activeStage.title}`}
                >
                  <Play size={13} />
                </button>
              )}
            </div>
          </div>
        )
      )}

      {/* Thumb-Zone Solve Playback Bar */}
      <div className="m-player-row">
        <button
          type="button"
          className="m-ctrl-btn"
          onClick={ctrl.handleGenerateNewCfopScramble}
          aria-label="Novo scramble"
        >
          <Shuffle size={17} />
        </button>
        <button
          type="button"
          className="m-ctrl-btn"
          onClick={ctrl.stepBackwardOnce}
          disabled={ctrl.stepIndex <= 0 || ctrl.isPlaying}
          aria-label="Voltar 1 movimento"
        >
          <StepBack size={18} />
        </button>
        <button
          type="button"
          className="m-play-btn"
          onClick={ctrl.handleTogglePlayCfopSolve}
          aria-label={ctrl.isPlaying ? 'Pausar' : 'Resolver CFOP'}
        >
          {ctrl.isPlaying && ctrl.cfopPhase === 'solve' ? <Pause size={21} /> : <Play size={21} />}
        </button>
        <button
          type="button"
          className="m-ctrl-btn"
          onClick={ctrl.stepForwardOnce}
          disabled={ctrl.stepIndex >= ctrl.steps.length || ctrl.isPlaying}
          aria-label="Avançar 1 movimento"
        >
          <StepForward size={18} />
        </button>
        <button
          type="button"
          className={`m-ctrl-btn speed-chip mono ${ctrl.speed !== 1 ? 'active' : ''}`}
          onClick={ctrl.cycleSpeed}
          aria-label="Alternar velocidade"
        >
          {ctrl.speed}×
        </button>
        <button
          type="button"
          className="m-ctrl-btn accent-subtle"
          onClick={() => setScrambleSheetOpen(true)}
          aria-label="Detalhes do scramble e etapas"
        >
          <FileText size={17} />
        </button>
      </div>

      {/* Bottom Sheet: Scramble & Full CFOP Breakdown */}
      <MobileBottomSheet
        open={scrambleSheetOpen}
        title="Scramble & Solve CFOP"
        subtitle={`${solve.totalMoves} movimentos HTM`}
        onClose={() => setScrambleSheetOpen(false)}
        tall={true}
      >
        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Scramble WCA ({solve.scrambleSteps.length} mov)</span>
            <button type="button" className="btn-ghost small" onClick={handleCopyScramble}>
              <Copy size={13} />
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <div className="setup-box mono">{solve.scramble}</div>
          <div className="m-sheet-action-grid">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                ctrl.handleAnimateCfopScramble();
                setScrambleSheetOpen(false);
              }}
            >
              <Play size={14} />
              Animar Setup
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                ctrl.handleGoToCfopScrambled();
                setScrambleSheetOpen(false);
              }}
            >
              <RotateCcw size={14} />
              Início
            </button>
          </div>
        </div>

        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Inserir Scramble Próprio</span>
          </div>
          <textarea
            className="alg-textarea mono"
            rows={2}
            value={customScramble}
            onChange={(e) => setCustomScramble(e.target.value)}
            placeholder="Ex: R2 D' F2 U B2 L2 D..."
          />
          {customScramble.trim() && !customValidation.valid && customValidation.error && (
            <div className="validation-error">
              <AlertCircle size={13} /> {customValidation.error}
            </div>
          )}
          <button
            type="button"
            className="btn-primary full-width"
            disabled={!customValidation.valid || customValidation.steps.length === 0}
            onClick={handleApplyCustom}
          >
            Calcular Solve
          </button>
        </div>

        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Todas as Etapas</span>
          </div>
          <div className="cfop-timeline">
            {solve.stages.map((st) => (
              <button
                key={st.id}
                type="button"
                className="m-timeline-row"
                onClick={() => {
                  ctrl.handleJumpToCfopStep(st.startStepIndex);
                  setScrambleSheetOpen(false);
                }}
              >
                <div className="cfop-stage-top">
                  <span className={`cfop-stage-tag tag-${st.stage.toLowerCase()}`}>{st.stage}</span>
                  <strong className="cfop-stage-title">{st.title}</strong>
                  <span className="cfop-stage-moves">{st.skipped ? 'Skip' : `${st.steps.length}m`}</span>
                </div>
                {st.notation && <code className="cfop-stage-alg mono">{st.notation}</code>}
              </button>
            ))}
          </div>
        </div>
      </MobileBottomSheet>
    </div>
  );
};
