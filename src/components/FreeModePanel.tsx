import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, Keyboard, Play, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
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
  { group: 'Rotações do Cubo', tokens: ['x', "x'", 'y', "y'", 'y2', 'z', "z'"] },
];

const PRESET_EXAMPLES = [
  { label: 'Sexy Move ×6', alg: "(R U R' U')6" },
  { label: 'T-Perm', alg: "(R U R' U') (R' F R2 U') R' U' (R U R' F')" },
  { label: "Ga-Perm {D U'}", alg: "R2 U (R' U R' U') (R U' R2) {D U'} (R' U R D')" },
  { label: 'Superflip (20m)', alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2" },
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
  "M'": '5/6',
  y: ';',
  "y'": 'A',
  x: 'T/Y',
  "x'": 'N/B',
  z: 'P',
  "z'": 'Q',
};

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
      <div className="panel-section">
        <div className="panel-title-row">
          <h3>Teclado em Tempo Real</h3>
          <span className={`realtime-pill ${keyboardPaused ? 'paused' : 'live'}`}>
            <span className="realtime-dot" />
            <Keyboard size={13} />
            {keyboardPaused ? 'Pausado (texto)' : 'Ao Vivo'}
          </span>
        </div>

        <div className="layout-switcher">
          <button
            type="button"
            className={`layout-tab ${keyboardLayout === 'notation' ? 'active' : ''}`}
            onClick={() => onChangeKeyboardLayout('notation')}
          >
            Notação Direta (R U F...)
          </button>
          <button
            type="button"
            className={`layout-tab ${keyboardLayout === 'speedcube' ? 'active' : ''}`}
            onClick={() => onChangeKeyboardLayout('speedcube')}
          >
            Speedcube (csTimer)
          </button>
        </div>

        <div className="free-quick-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onScramble(generateScramble(20))}
          >
            <Shuffle size={15} />
            Embaralhar (20)
          </button>
          <button type="button" className="btn-secondary" onClick={onUndoMove} disabled={history.length === 0}>
            <Undo2 size={15} />
            Desfazer
          </button>
          <button type="button" className="btn-ghost" onClick={onResetCube}>
            <RotateCcw size={15} />
            Resetar
          </button>
        </div>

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

        {keyboardLayout === 'notation' ? (
          <p className="kbd-hint">
            Tempo real sem fila bloqueada: digite <kbd>R</kbd> <kbd>L</kbd> <kbd>U</kbd> <kbd>D</kbd>{' '}
            <kbd>F</kbd> <kbd>B</kbd> <kbd>M</kbd> <kbd>E</kbd> <kbd>S</kbd> <kbd>X</kbd> <kbd>Y</kbd>{' '}
            <kbd>Z</kbd> (<kbd>Shift</kbd> = anti-horário <code>'</code>) • <kbd>Backspace</kbd> desfaz.
          </p>
        ) : (
          <p className="kbd-hint">
            Layout csTimer (2 mãos sem Shift): <kbd>I</kbd>/<kbd>K</kbd>=R/R&apos;,{' '}
            <kbd>J</kbd>/<kbd>F</kbd>=U/U&apos;, <kbd>H</kbd>/<kbd>G</kbd>=F/F&apos;,{' '}
            <kbd>D</kbd>/<kbd>E</kbd>=L/L&apos;, <kbd>S</kbd>/<kbd>L</kbd>=D/D&apos;,{' '}
            <kbd>W</kbd>/<kbd>O</kbd>=B/B&apos;, <kbd>U</kbd>/<kbd>M</kbd>=Rw/Rw&apos;,{' '}
            <kbd>;</kbd>/<kbd>A</kbd>=y/y&apos; • <kbd>Backspace</kbd> desfaz.
          </p>
        )}
      </div>

      <div className="panel-section">
        <div className="panel-title-row">
          <h3>Histórico ({history.length})</h3>
          <div className="toolbar-group">
            <span className={`solved-pill ${isSolved ? 'solved' : ''}`}>
              {isSolved ? 'Resolvido' : 'Em Movimento'}
            </span>
            <button
              type="button"
              className="btn-ghost small"
              onClick={handleCopyHistory}
              disabled={history.length === 0}
            >
              <Copy size={13} />
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
          </div>
        </div>
        <div className="history-box mono">
          {history.length === 0 ? (
            <span className="muted-text">Digite no teclado ou clique nos botões acima...</span>
          ) : (
            history.join(' ')
          )}
        </div>
      </div>

      <div className="panel-section">
        <div className="panel-title-row">
          <h3>Testador de Notação 3×3</h3>
          {customAlg.trim() ? (
            validation.valid ? (
              <span className="status-ok">
                <CheckCircle2 size={14} /> {validation.steps.length} passos válidos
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
          rows={2}
          value={customAlg}
          onChange={(e) => setCustomAlg(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              (e.currentTarget as HTMLTextAreaElement).blur();
            }
          }}
          placeholder="Ex: (R U R' U')3, Rw U2' R', {U D'}, M2' U M... (Esc volta ao teclado ao vivo)"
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
            title="Aplica o inverso no cubo resolvido e anima o algoritmo para resolver"
          >
            <Play size={15} />
            Setup Inverso + Animar
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={!validation.valid || validation.steps.length === 0}
            onClick={() => onLoadCustomAlgorithm(customAlg, false)}
            title="Executa a sequência a partir do estado atual do cubo"
          >
            Executar no Estado Atual
          </button>
        </div>
      </div>
    </div>
  );
};
