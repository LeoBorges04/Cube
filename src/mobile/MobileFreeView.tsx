import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipBack,
  StepBack,
  StepForward,
  Undo2,
  X,
} from 'lucide-react';
import { CubeController } from '../hooks/useCubeController';
import { generateScramble, validateAlgorithm } from '../cube/notation';
import { NotationStrip } from '../components/NotationStrip';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileFreeViewProps {
  ctrl: CubeController;
}

type TouchPadTab = 'faces' | 'wide' | 'rotations';

const FACE_COLUMNS: { base: string; accent: string }[] = [
  { base: 'R', accent: 'face-r' },
  { base: 'U', accent: 'face-u' },
  { base: 'F', accent: 'face-f' },
  { base: 'L', accent: 'face-l' },
  { base: 'D', accent: 'face-d' },
  { base: 'B', accent: 'face-b' },
];

const WIDE_SLICE_MOVES = [
  'Rw',
  "Rw'",
  'Lw',
  "Lw'",
  'Uw',
  "Uw'",
  'Dw',
  "Dw'",
  'Fw',
  "Fw'",
  'M',
  "M'",
  "M2'",
  'E',
  "E'",
  'S',
  "S'",
];

const ROTATION_MOVES = ['x', "x'", 'y', "y'", 'y2', 'z', "z'"];

const PRESET_EXAMPLES = [
  { label: 'Sexy ×6', alg: "(R U R' U')6" },
  { label: 'T-Perm', alg: "(R U R' U') (R' F R2 U') R' U' (R U R' F')" },
  { label: 'Ga-Perm', alg: "R2 U (R' U R' U') (R U' R2) {D U'} (R' U R D')" },
  { label: 'Superflip', alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2" },
];

/**
 * Dedicated Mobile Touch-First Free Cube Mode.
 * Deliberately contains ZERO PC keyboard controls, layout switchers, or kbd hints.
 */
export const MobileFreeView: React.FC<MobileFreeViewProps> = ({ ctrl }) => {
  const [padTab, setPadTab] = useState<TouchPadTab>('faces');
  const [testerOpen, setTesterOpen] = useState(false);
  const [customAlg, setCustomAlg] = useState("(R U R' U') (R' F R2 U') R' U' (R U R' F')");
  const [copied, setCopied] = useState(false);

  const validation = useMemo(() => validateAlgorithm(customAlg), [customAlg]);

  const handleCopyHistory = () => {
    if (ctrl.freeHistory.length === 0) return;
    navigator.clipboard?.writeText(ctrl.freeHistory.join(' '));
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const hasLoadedAlg = ctrl.steps.length > 0;

  return (
    <div className="m-dock-content m-free-dock">
      {hasLoadedAlg ? (
        <>
          <div className="m-free-header">
            <div className="m-notation-scroll">
              <NotationStrip
                steps={ctrl.steps}
                currentStepIndex={ctrl.stepIndex}
                animatingIndex={ctrl.animatingIndex}
                onJumpToStep={ctrl.jumpToStep}
                singleLine={true}
              />
            </div>
            <span className="m-step-badge mono">
              {ctrl.stepIndex}/{ctrl.steps.length}
            </span>
            <button
              type="button"
              className="m-mini-action"
              onClick={() => ctrl.handleResetFreeCube()}
              aria-label="Voltar ao pad livre"
            >
              <X size={15} />
            </button>
          </div>

          <div className="m-player-row">
            <button
              type="button"
              className="m-ctrl-btn"
              onClick={() => ctrl.jumpToStep(0)}
              aria-label="Reiniciar algoritmo"
            >
              <SkipBack size={17} />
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
              onClick={ctrl.togglePlayPause}
              aria-label={ctrl.isPlaying ? 'Pausar' : 'Reproduzir'}
            >
              {ctrl.isPlaying ? <Pause size={21} /> : <Play size={21} />}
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
              aria-label="Velocidade"
            >
              {ctrl.speed}×
            </button>
            <button
              type="button"
              className="m-ctrl-btn accent-subtle"
              onClick={() => setTesterOpen(true)}
              aria-label="Editar algoritmo"
            >
              <Code2 size={17} />
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Compact History Tape + Quick Touch Actions */}
          <div className="m-free-header">
            <div className="m-history-tape mono">
              {ctrl.freeHistory.length === 0 ? (
                <span className="m-history-placeholder">Toque nos movimentos abaixo</span>
              ) : (
                ctrl.freeHistory.slice(-14).join(' ')
              )}
            </div>

            <div className="m-free-actions">
              {ctrl.freeHistory.length > 0 && (
                <button
                  type="button"
                  className={`m-mini-action ${copied ? 'active' : ''}`}
                  onClick={handleCopyHistory}
                  aria-label="Copiar histórico"
                >
                  <Copy size={14} />
                </button>
              )}
              <button
                type="button"
                className="m-mini-action"
                onClick={ctrl.handleUndoFreeMove}
                disabled={ctrl.freeHistory.length === 0}
                aria-label="Desfazer"
              >
                <Undo2 size={15} />
              </button>
              <button
                type="button"
                className="m-mini-action"
                onClick={() => ctrl.handleScrambleFreeCube(generateScramble(20))}
                aria-label="Embaralhar"
              >
                <Shuffle size={15} />
              </button>
              <button
                type="button"
                className="m-mini-action"
                onClick={ctrl.handleResetFreeCube}
                aria-label="Resetar cubo"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="m-mini-action accent"
                onClick={() => setTesterOpen(true)}
                aria-label="Testar algoritmo"
              >
                <Code2 size={15} />
              </button>
            </div>
          </div>

          {/* Pad Category Switcher */}
          <div className="m-pad-tabs">
            <button
              type="button"
              className={`m-pad-tab ${padTab === 'faces' ? 'active' : ''}`}
              onClick={() => setPadTab('faces')}
            >
              Faces
            </button>
            <button
              type="button"
              className={`m-pad-tab ${padTab === 'wide' ? 'active' : ''}`}
              onClick={() => setPadTab('wide')}
            >
              Largas & Meios
            </button>
            <button
              type="button"
              className={`m-pad-tab ${padTab === 'rotations' ? 'active' : ''}`}
              onClick={() => setPadTab('rotations')}
            >
              Rotações
            </button>
          </div>

          {/* Ergonomic Thumb Matrix (zero keyboard hints!) */}
          {padTab === 'faces' && (
            <div className="m-touch-matrix" role="group" aria-label="Movimentos das faces">
              {(['', "'", '2'] as const).map((suffix) =>
                FACE_COLUMNS.map(({ base, accent }) => {
                  const tok = `${base}${suffix}`;
                  return (
                    <button
                      key={tok}
                      type="button"
                      className={`m-touch-key mono ${accent} ${
                        ctrl.lastMoveToken === tok ? 'is-pressed' : ''
                      }`}
                      onClick={() => ctrl.handleManualMove(tok)}
                    >
                      {tok}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {padTab === 'wide' && (
            <div className="m-touch-grid-wide" role="group" aria-label="Camadas largas e meios">
              {WIDE_SLICE_MOVES.map((tok) => (
                <button
                  key={tok}
                  type="button"
                  className={`m-touch-key compact mono ${
                    ctrl.lastMoveToken === tok ? 'is-pressed' : ''
                  }`}
                  onClick={() => ctrl.handleManualMove(tok)}
                >
                  {tok}
                </button>
              ))}
            </div>
          )}

          {padTab === 'rotations' && (
            <div className="m-touch-grid-rot" role="group" aria-label="Rotações do cubo">
              {ROTATION_MOVES.map((tok) => (
                <button
                  key={tok}
                  type="button"
                  className={`m-touch-key mono ${ctrl.lastMoveToken === tok ? 'is-pressed' : ''}`}
                  onClick={() => ctrl.handleManualMove(tok)}
                >
                  {tok}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Bottom Sheet: Algorithm Tester */}
      <MobileBottomSheet
        open={testerOpen}
        title="Testar Algoritmo"
        subtitle="Cole ou escolha um exemplo para animar no 3D"
        onClose={() => setTesterOpen(false)}
      >
        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Notação 3×3</span>
            {customAlg.trim() ? (
              validation.valid ? (
                <span className="status-ok">
                  <CheckCircle2 size={13} /> {validation.steps.length} mov
                </span>
              ) : (
                <span className="status-err">
                  <AlertCircle size={13} /> Inválida
                </span>
              )
            ) : null}
          </div>

          <textarea
            className="alg-textarea mono"
            rows={3}
            value={customAlg}
            onChange={(e) => setCustomAlg(e.target.value)}
            placeholder="Ex: (R U R' U')3, Rw U2' R', {U D'}..."
          />

          {!validation.valid && validation.error && (
            <div className="validation-error">{validation.error}</div>
          )}

          <div className="preset-chips">
            {PRESET_EXAMPLES.map((p) => (
              <button
                key={p.label}
                type="button"
                className="chip-small"
                onClick={() => setCustomAlg(p.alg)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="m-sheet-action-grid">
            <button
              type="button"
              className="btn-primary"
              disabled={!validation.valid || validation.steps.length === 0}
              onClick={() => {
                ctrl.handleLoadCustomAlgorithm(customAlg, true);
                setTesterOpen(false);
              }}
            >
              <Play size={14} />
              Setup + Animar
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!validation.valid || validation.steps.length === 0}
              onClick={() => {
                ctrl.handleLoadCustomAlgorithm(customAlg, false);
                setTesterOpen(false);
              }}
            >
              Executar Agora
            </button>
          </div>
        </div>
      </MobileBottomSheet>
    </div>
  );
};
