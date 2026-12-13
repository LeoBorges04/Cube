import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  HelpCircle,
  Keyboard,
  Play,
  RotateCcw,
  Shuffle,
  Undo2,
} from 'lucide-react';
import { generateScramble, validateAlgorithm } from '../cube/notation';

export type KeyboardLayout = 'notation' | 'speedcube';

interface FreeModePanelProps {
  history: string[];
  isSolved: boolean;
  keyboardLayout: KeyboardLayout;
  lastKeyMove: string | null;
  keyboardPaused: boolean;
  onChangeKeyboardLayout: (layout: KeyboardLayout) => void;
  onManualMove: (token: string) => void;
  onUndoMove: () => void;
  onResetCube: () => void;
  onScramble: (scramble: string) => void;
  onLoadCustomAlgorithm: (notation: string, applyInverseSetup: boolean) => void;
}

const FACE_ROWS = [
  ['R', "R'", 'R2'],
  ['U', "U'", 'U2'],
  ['F', "F'", 'F2'],
  ['L', "L'", 'L2'],
  ['D', "D'", 'D2'],
  ['B', "B'", 'B2'],
];

const EXTRA_MOVES = [
  { group: 'Camadas Largas', tokens: ['Rw', "Rw'", 'Lw', "Lw'", 'Uw', "Uw'", 'Dw', "Dw'", 'Fw', "Fw'"] },
  { group: 'Meios (Slices)', tokens: ['M', "M'", "M2'", 'E', "E'", 'S', "S'"] },
  { group: 'Rotações', tokens: ['x', "x'", 'y', "y'", 'y2', 'z', "z'"] },
];

const PRESET_EXAMPLES = [
  { label: 'Sexy ×6', alg: "(R U R' U')6" },
  { label: 'T-Perm', alg: "(R U R' U') (R' F R2 U') R' U' (R U R' F')" },
  { label: 'Ga-Perm', alg: "R2 U (R' U R' U') (R U' R2) {D U'} (R' U R D')" },
  { label: 'Superflip', alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2" },
];

const SPEEDCUBE_KEY_HINT: Record<string, string> = {
  R: 'I',
  "R'": 'K',
  U: 'J',
  "U'": 'F',
  F: 'H',
  "F'": 'G',
  L: 'D',
  "L'": 'E',
  D: 'S',
  "D'": 'L',
  B: 'W',
  "B'": 'O',
  Rw: 'U',
  "Rw'": 'M',
  Lw: 'V',
  "Lw'": 'R',
  M: '.',
  "M'": '5',
  y: ';',
  "y'": 'A',
  x: 'T',
  "x'": 'N',
  z: 'P',
  "z'": 'Q',
};

/**
 * Desktop-only Free Mode Panel.
 * Includes live PC keyboard controls (Direct Notation & csTimer Speedcube layouts)
 * organized with progressive disclosure to prevent visual overload.
 */
export const FreeModePanel: React.FC<FreeModePanelProps> = ({
  history,
  isSolved,
  keyboardLayout,
  lastKeyMove,
  keyboardPaused,
  onChangeKeyboardLayout,
  onManualMove,
  onUndoMove,
  onResetCube,
  onScramble,
  onLoadCustomAlgorithm,
}) => {
  const [activeTab, setActiveTab] = useState<'controls' | 'tester'>('controls');
  const [padTab, setPadTab] = useState<'faces' | 'extras'>('faces');
  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [customAlg, setCustomAlg] = useState("(R U R' U') (R' F R2 U') R' U' (R U R' F')");
  const [copied, setCopied] = useState(false);

  const validation = useMemo(() => validateAlgorithm(customAlg), [customAlg]);

  const handleCopyHistory = () => {
    if (history.length === 0) return;
    navigator.clipboard?.writeText(history.join(' '));
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const getKeySublabel = (tok: string): string | null => {
    if (keyboardLayout === 'speedcube') {
      return SPEEDCUBE_KEY_HINT[tok] ?? null;
    }
    if (tok.length === 1) return tok.toUpperCase();
    if (tok.length === 2 && tok.endsWith("'")) return `⇧${tok[0].toUpperCase()}`;
    return null;
  };

  return (
    <div className="free-panel">
      {/* Top Panel Mode Tabs: Controls vs Algorithm Tester */}
      <div className="segmented-tabs">
        <button
          type="button"
          className={`segmented-tab ${activeTab === 'controls' ? 'active' : ''}`}
          onClick={() => setActiveTab('controls')}
        >
          Controle & Teclado
        </button>
        <button
          type="button"
          className={`segmented-tab ${activeTab === 'tester' ? 'active' : ''}`}
          onClick={() => setActiveTab('tester')}
        >
          Testador de Notação
        </button>
      </div>

      {activeTab === 'controls' ? (
        <>
          <div className="panel-section">
            <div className="panel-title-row">
              <span className={`realtime-pill ${keyboardPaused ? 'paused' : 'live'}`}>
                <span className="realtime-dot" />
                <Keyboard size={13} />
                {keyboardPaused ? 'Teclado pausado' : 'Teclado ao vivo'}
              </span>

              <div className="toolbar-group">
                <div className="mini-segmented">
                  <button
                    type="button"
                    className={`mini-seg-btn ${keyboardLayout === 'notation' ? 'active' : ''}`}
                    onClick={() => onChangeKeyboardLayout('notation')}
                    title="Teclas correspondem às letras da notação (Shift = linha)"
                  >
                    Direta
                  </button>
                  <button
                    type="button"
                    className={`mini-seg-btn ${keyboardLayout === 'speedcube' ? 'active' : ''}`}
                    onClick={() => onChangeKeyboardLayout('speedcube')}
                    title="Layout ergonômico de 2 mãos estilo csTimer"
                  >
                    csTimer
                  </button>
                </div>
                <button
                  type="button"
                  className={`icon-btn sm ${showKeyGuide ? 'active' : ''}`}
                  onClick={() => setShowKeyGuide((v) => !v)}
                  title="Ver atalhos do teclado"
                >
                  <HelpCircle size={14} />
                </button>
              </div>
            </div>

            {showKeyGuide && (
              <div className="kbd-guide-box">
                {keyboardLayout === 'notation' ? (
                  <p className="kbd-hint">
                    Digite <kbd>R</kbd> <kbd>L</kbd> <kbd>U</kbd> <kbd>D</kbd> <kbd>F</kbd>{' '}
                    <kbd>B</kbd> <kbd>M</kbd> <kbd>E</kbd> <kbd>S</kbd> <kbd>X</kbd> <kbd>Y</kbd>{' '}
                    <kbd>Z</kbd> (<kbd>Shift</kbd> = anti-horário) • <kbd>Backspace</kbd> desfaz.
                  </p>
                ) : (
                  <p className="kbd-hint">
                    <kbd>I</kbd>/<kbd>K</kbd> R/R&apos; • <kbd>J</kbd>/<kbd>F</kbd> U/U&apos; •{' '}
                    <kbd>H</kbd>/<kbd>G</kbd> F/F&apos; • <kbd>D</kbd>/<kbd>E</kbd> L/L&apos; •{' '}
                    <kbd>S</kbd>/<kbd>L</kbd> D/D&apos; • <kbd>W</kbd>/<kbd>O</kbd> B/B&apos; •{' '}
                    <kbd>;</kbd>/<kbd>A</kbd> y/y&apos; • <kbd>Backspace</kbd> desfaz.
                  </p>
                )}
              </div>
            )}

            <div className="free-quick-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onScramble(generateScramble(20))}
              >
                <Shuffle size={14} />
                Embaralhar
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={onUndoMove}
                disabled={history.length === 0}
              >
                <Undo2 size={14} />
                Desfazer
              </button>
              <button type="button" className="btn-ghost" onClick={onResetCube}>
                <RotateCcw size={14} />
                Reset
              </button>
            </div>

            <div className="pad-subtabs">
              <button
                type="button"
                className={`pad-subtab ${padTab === 'faces' ? 'active' : ''}`}
                onClick={() => setPadTab('faces')}
              >
                Faces Principais
              </button>
              <button
                type="button"
                className={`pad-subtab ${padTab === 'extras' ? 'active' : ''}`}
                onClick={() => setPadTab('extras')}
              >
                Largas, Meios & Rotações
              </button>
            </div>

            {padTab === 'faces' ? (
              <div className="move-pad-grid">
                {FACE_ROWS.map((row) => (
                  <div key={row[0]} className="move-pad-row">
                    {row.map((tok) => {
                      const sub = getKeySublabel(tok);
                      return (
                        <button
                          key={tok}
                          type="button"
                          className={`move-btn mono ${lastKeyMove === tok ? 'is-pressed' : ''}`}
                          onClick={() => onManualMove(tok)}
                        >
                          <span>{tok}</span>
                          {sub && <span className="move-btn-kbd">{sub}</span>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <div className="extra-moves-stack">
                {EXTRA_MOVES.map((sec) => (
                  <div key={sec.group} className="extra-moves-group">
                    <span className="extra-group-label">{sec.group}</span>
                    <div className="extra-moves-row">
                      {sec.tokens.map((tok) => {
                        const sub = getKeySublabel(tok);
                        return (
                          <button
                            key={tok}
                            type="button"
                            className={`move-btn small mono ${lastKeyMove === tok ? 'is-pressed' : ''}`}
                            onClick={() => onManualMove(tok)}
                          >
                            <span>{tok}</span>
                            {sub && <span className="move-btn-kbd">{sub}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel-section compact-section">
            <div className="panel-title-row">
              <div className="toolbar-group">
                <h3>Histórico</h3>
                <span className="pill-badge">{history.length}</span>
              </div>
              <div className="toolbar-group">
                <span className={`solved-pill ${isSolved ? 'solved' : ''}`}>
                  {isSolved ? 'Resolvido' : 'Ativo'}
                </span>
                <button
                  type="button"
                  className="btn-ghost small"
                  onClick={handleCopyHistory}
                  disabled={history.length === 0}
                >
                  <Copy size={13} />
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>
            <div className="history-box mono">
              {history.length === 0 ? (
                <span className="muted-text">Use o teclado ou clique nos movimentos…</span>
              ) : (
                history.join(' ')
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="panel-section">
          <div className="panel-title-row">
            <h3>Testador de Algoritmo</h3>
            {customAlg.trim() ? (
              validation.valid ? (
                <span className="status-ok">
                  <CheckCircle2 size={14} /> {validation.steps.length} mov
                </span>
              ) : (
                <span className="status-err">
                  <AlertCircle size={14} /> Inválida
                </span>
              )
            ) : null}
          </div>

          <textarea
            id="custom-alg-input"
            name="customAlgorithm"
            className="alg-textarea mono"
            rows={3}
            value={customAlg}
            onChange={(e) => setCustomAlg(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                (e.currentTarget as HTMLTextAreaElement).blur();
              }
            }}
            placeholder="Ex: (R U R' U')3, Rw U2' R', {U D'}, M2' U M..."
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

          <div className="free-alg-actions">
            <button
              type="button"
              className="btn-primary"
              disabled={!validation.valid || validation.steps.length === 0}
              onClick={() => onLoadCustomAlgorithm(customAlg, true)}
            >
              <Play size={14} />
              Setup + Animar
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!validation.valid || validation.steps.length === 0}
              onClick={() => onLoadCustomAlgorithm(customAlg, false)}
            >
              No Estado Atual
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
