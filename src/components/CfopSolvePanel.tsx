import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Edit3,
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
      {/* Compact Scramble Bar */}
      <div className="panel-section">
        <div className="panel-title-row">
          <div className="toolbar-group">
            <h3>Scramble WCA</h3>
            <span className="pill-badge">{solveResult.scrambleSteps.length} mov</span>
          </div>
          <div className="toolbar-group">
            <button
              type="button"
              className="icon-btn sm"
              onClick={onAnimateScrambleSetup}
              title="Animar aplicação do scramble"
            >
              <Play size={13} />
            </button>
            <button
              type="button"
              className="icon-btn sm"
              onClick={onGoToScrambledState}
              title="Voltar ao início embaralhado"
            >
              <RotateCcw size={13} />
            </button>
            <button
              type="button"
              className={`icon-btn sm ${copied ? 'active' : ''}`}
              onClick={handleCopyScramble}
              title={copied ? 'Copiado!' : 'Copiar scramble'}
            >
              <Copy size={13} />
            </button>
            <button
              type="button"
              className={`icon-btn sm ${showCustomInput ? 'active' : ''}`}
              onClick={() => setShowCustomInput((v) => !v)}
              title="Inserir scramble personalizado"
            >
              <Edit3 size={13} />
            </button>
          </div>
        </div>

        <div className="setup-box mono cfop-scramble-box">{solveResult.scramble}</div>

        <button type="button" className="btn-secondary full-width" onClick={onGenerateNewScramble}>
          <Shuffle size={14} />
          Novo Scramble
        </button>

        {showCustomInput && (
          <div className="custom-scramble-drawer">
            <textarea
              id="custom-wca-scramble"
              name="customWcaScramble"
              className="alg-textarea mono"
              rows={2}
              value={customScramble}
              onChange={(e) => setCustomScramble(e.target.value)}
              placeholder="Cole um scramble WCA (ex: R2 D' F2 U B2 L2...)"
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
              Calcular Solve CFOP
            </button>
          </div>
        )}
      </div>

      {/* CFOP Solve Timeline */}
      <div className="panel-section">
        <div className="panel-title-row">
          <div>
            <h3>Solve CFOP</h3>
            <span className="muted-text">{solveResult.totalMoves} mov HTM</span>
          </div>
          <button
            type="button"
            className="btn-primary small-pad"
            onClick={onTogglePlaySolve}
          >
            {isPlaying && playbackPhase === 'solve' ? (
              <>
                <Pause size={14} />
                Pausar
              </>
            ) : (
              <>
                <Sparkles size={14} />
                Resolver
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
                      {isDone && <CheckCircle2 size={13} className="mastered-icon" />}
                      <span className="cfop-stage-moves">
                        {st.skipped ? 'Skip' : `${st.steps.length}m`}
                      </span>
                    </div>
                  </div>
                  {st.notation ? (
                    <code className="cfop-stage-alg mono">{st.notation}</code>
                  ) : (
                    <span className="cfop-stage-skip-note">Skip automático</span>
                  )}
                </div>

                {st.steps.length > 0 && (
                  <button
                    type="button"
                    className="cfop-stage-play-btn"
                    onClick={() => onPlayStage(st)}
                    title={`Animar ${st.title}`}
                  >
                    <Play size={12} />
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
