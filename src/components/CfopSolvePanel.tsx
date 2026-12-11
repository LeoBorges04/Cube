import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { CfopSolveResult, CfopSolveStage } from '../cube/cfopSolver';
import { validateAlgorithm } from '../cube/notation';

export type CfopPlaybackPhase = 'solve' | 'scramble';

interface CfopSolvePanelProps {
  solveResult: CfopSolveResult;
  playbackPhase: CfopPlaybackPhase;
  currentStepIndex: number;
  isPlaying: boolean;
  onGenerateNewScramble: () => void;
  onApplyCustomScramble: (scramble: string) => void;
  onAnimateScrambleSetup: () => void;
  onGoToScrambledState: () => void;
  onTogglePlaySolve: () => void;
  onJumpToSolveStep: (stepIndex: number) => void;
  onPlayStage: (stage: CfopSolveStage) => void;
}

export const CfopSolvePanel: React.FC<CfopSolvePanelProps> = ({
  solveResult,
  playbackPhase,
  currentStepIndex,
  isPlaying,
  onGenerateNewScramble,
  onApplyCustomScramble,
  onAnimateScrambleSetup,
  onGoToScrambledState,
  onTogglePlaySolve,
  onJumpToSolveStep,
  onPlayStage,
}) => {
  const [copied, setCopied] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customScramble, setCustomScramble] = useState('');

  const customValidation = useMemo(() => validateAlgorithm(customScramble), [customScramble]);

  const handleCopyScramble = () => {
    navigator.clipboard?.writeText(solveResult.scramble);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const handleApplyCustom = () => {
    if (!customValidation.valid || customValidation.steps.length === 0) return;
    onApplyCustomScramble(customScramble.trim());
    setShowCustomInput(false);
  };

  return (
    <div className="cfop-solve-panel">
      {/* Official Scramble Setup Card */}
      <div className="panel-section">
        <div className="panel-title-row">
          <div>
            <h3>Scramble Oficial (WCA 3×3)</h3>
            <span className="muted-text">Setup a partir do cubo resolvido (U=Amarelo, F=Azul)</span>
          </div>
          <span className="pill-badge">{solveResult.scrambleSteps.length} mov</span>
        </div>

        <div className="setup-box mono cfop-scramble-box">{solveResult.scramble}</div>

        <div className="cfop-scramble-actions">
          <button type="button" className="btn-primary" onClick={onGenerateNewScramble}>
            <Shuffle size={15} />
            Novo Scramble
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={onAnimateScrambleSetup}
            title="Começa do cubo resolvido e anima o scramble até o estado embaralhado"
          >
            <Play size={14} />
            Animar Setup
          </button>
          <button
            type="button"
            className="btn-ghost small"
            onClick={handleCopyScramble}
            title="Copiar scramble"
          >
            <Copy size={14} />
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
        </div>

        <div className="cfop-scramble-subrow">
          <button
            type="button"
            className="btn-ghost small"
            onClick={onGoToScrambledState}
          >
            <RotateCcw size={13} />
            Voltar ao Estado Embaralhado
          </button>
          <button
            type="button"
            className="btn-ghost small"
            onClick={() => setShowCustomInput((v) => !v)}
          >
            {showCustomInput ? 'Fechar Scramble Próprio' : 'Inserir Scramble Próprio'}
          </button>
        </div>

        {showCustomInput && (
          <div className="custom-scramble-drawer">
            <textarea
              id="custom-wca-scramble"
              name="customWcaScramble"
              className="alg-textarea mono"
              rows={2}
              value={customScramble}
              onChange={(e) => setCustomScramble(e.target.value)}
              placeholder="Cole um scramble WCA aqui (ex: R2 D' F2 U B2 L2 D...)"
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
              Aplicar Scramble & Calcular Solve CFOP
            </button>
          </div>
        )}
      </div>

      {/* CFOP Solve Timeline Card */}
      <div className="panel-section">
        <div className="panel-title-row">
          <div>
            <h3>Solve Completa — Método CFOP</h3>
            <span className="muted-text">
              {solveResult.totalMoves} mov HTM • calculado em {solveResult.solveTimeMs} ms
            </span>
          </div>
          <button
            type="button"
            className="btn-primary small-pad"
            onClick={onTogglePlaySolve}
          >
            {isPlaying && playbackPhase === 'solve' ? (
              <>
                <Pause size={15} />
                Pausar
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Resolver CFOP
              </>
            )}
          </button>
        </div>

        <div className="cfop-timeline">
          {solveResult.stages.map((st) => {
            const isSolvePhase = playbackPhase === 'solve';
            const isDone =
              isSolvePhase &&
              (st.steps.length === 0
                ? currentStepIndex >= st.startStepIndex
                : currentStepIndex >= st.endStepIndex);
            const isCurrent =
              isSolvePhase &&
              st.steps.length > 0 &&
              currentStepIndex >= st.startStepIndex &&
              currentStepIndex < st.endStepIndex;

            return (
              <div
                key={st.id}
                className={[
                  'cfop-stage-card',
                  `cfop-type-${st.stage.toLowerCase()}`,
                  isCurrent ? 'is-current' : '',
                  isDone ? 'is-done' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div
                  className="cfop-stage-main"
                  role="button"
                  tabIndex={0}
                  onClick={() => onJumpToSolveStep(st.startStepIndex)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onJumpToSolveStep(st.startStepIndex);
                    }
                  }}
                >
                  <div className="cfop-stage-top">
                    <span className={`cfop-stage-tag tag-${st.stage.toLowerCase()}`}>
                      {st.stage}
                    </span>
                    <strong className="cfop-stage-title">{st.title}</strong>
                    <div className="cfop-stage-right">
                      {isDone && <CheckCircle2 size={14} className="mastered-icon" />}
                      <span className="cfop-stage-moves">
                        {st.skipped ? 'Skip' : `${st.steps.length} mov`}
                      </span>
                    </div>
                  </div>
                  <div className="cfop-stage-sub">{st.subtitle}</div>
                  {st.notation ? (
                    <code className="cfop-stage-alg mono">{st.notation}</code>
                  ) : (
                    <span className="cfop-stage-skip-note">Etapa já concluída automaticamente.</span>
                  )}
                </div>

                {st.steps.length > 0 && (
                  <button
                    type="button"
                    className="cfop-stage-play-btn"
                    onClick={() => onPlayStage(st)}
                    title={`Animar apenas a etapa: ${st.title}`}
                  >
                    <Play size={13} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

