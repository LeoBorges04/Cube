import { AtomicMove, AxisKey, BaseMove, MoveStep } from './types';

interface MoveSpec {
  axis: AxisKey;
  layers: number[];
  /** Quarter turns (+1 = +90 deg CCW around axis, -1 = -90 deg CW around axis) for plain move */
  baseQuarter: 1 | -1;
}

/**
 * Right-handed coordinate system:
 * +X = R, -X = L, +Y = U, -Y = D, +Z = F, -Z = B.
 * Looking from outside a face toward the origin, a WCA clockwise 90° move is
 * -90° around the outward normal vector.
 * Slices: M follows L (+X axis, +90°), E follows D (+Y axis, +90°), S follows F (+Z axis, -90°).
 * Rotations: x follows R (-90° around X), y follows U (-90° around Y), z follows F (-90° around Z).
 */
const MOVE_SPECS: Record<BaseMove, MoveSpec> = {
  R: { axis: 'x', layers: [1], baseQuarter: -1 },
  L: { axis: 'x', layers: [-1], baseQuarter: 1 },
  U: { axis: 'y', layers: [1], baseQuarter: -1 },
  D: { axis: 'y', layers: [-1], baseQuarter: 1 },
  F: { axis: 'z', layers: [1], baseQuarter: -1 },
  B: { axis: 'z', layers: [-1], baseQuarter: 1 },

  Rw: { axis: 'x', layers: [0, 1], baseQuarter: -1 },
  Lw: { axis: 'x', layers: [-1, 0], baseQuarter: 1 },
  Uw: { axis: 'y', layers: [0, 1], baseQuarter: -1 },
  Dw: { axis: 'y', layers: [-1, 0], baseQuarter: 1 },
  Fw: { axis: 'z', layers: [0, 1], baseQuarter: -1 },
  Bw: { axis: 'z', layers: [-1, 0], baseQuarter: 1 },

  M: { axis: 'x', layers: [0], baseQuarter: 1 },
  E: { axis: 'y', layers: [0], baseQuarter: 1 },
  S: { axis: 'z', layers: [0], baseQuarter: -1 },

  x: { axis: 'x', layers: [-1, 0, 1], baseQuarter: -1 },
  y: { axis: 'y', layers: [-1, 0, 1], baseQuarter: -1 },
  z: { axis: 'z', layers: [-1, 0, 1], baseQuarter: -1 },
};

const LOWERCASE_WIDE: Record<string, BaseMove> = {
  r: 'Rw',
  l: 'Lw',
  u: 'Uw',
  d: 'Dw',
  f: 'Fw',
  b: 'Bw',
};

export function normalizeNotationText(input: string): string {
  return input
    .replace(/[’‘`´]/g, "'")
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseAtomicMove(token: string): AtomicMove {
  const clean = normalizeNotationText(token);
  const match = /^([RLUDFB]w?|[rludfbMESxyz])(2'?|'|2)?$/.exec(clean);
  if (!match) {
    throw new Error(`Notação inválida: "${token}"`);
  }

  let rawBase = match[1];
  const modifier = match[2] || '';

  let base: BaseMove;
  if (rawBase in LOWERCASE_WIDE) {
    base = LOWERCASE_WIDE[rawBase];
  } else {
    base = rawBase as BaseMove;
  }

  const spec = MOVE_SPECS[base];
  if (!spec) {
    throw new Error(`Movimento desconhecido: "${token}"`);
  }

  let quarterTurns: number = spec.baseQuarter;
  if (modifier === "'") {
    quarterTurns = -spec.baseQuarter;
  } else if (modifier === '2') {
    quarterTurns = spec.baseQuarter * 2;
  } else if (modifier === "2'") {
    // Double turn in the inverse (counter-clockwise) direction per PDF fingertrick notation
    quarterTurns = -spec.baseQuarter * 2;
  }

  return {
    raw: clean,
    base,
    axis: spec.axis,
    layers: spec.layers,
    quarterTurns,
  };
}

export function invertAtomicMove(move: AtomicMove): AtomicMove {
  const spec = MOVE_SPECS[move.base];
  const invertedQuarters = -move.quarterTurns;

  let modifier = '';
  if (invertedQuarters === -spec.baseQuarter) {
    modifier = "'";
  } else if (invertedQuarters === spec.baseQuarter * 2) {
    modifier = '2';
  } else if (invertedQuarters === -spec.baseQuarter * 2) {
    modifier = "2'";
  }

  return {
    ...move,
    raw: `${move.base}${modifier}`,
    quarterTurns: invertedQuarters,
  };
}

export function invertMoveStep(step: MoveStep): MoveStep {
  const invertedMoves = step.moves.map(invertAtomicMove);
  const label =
    invertedMoves.length > 1
      ? `{${invertedMoves.map((m) => m.raw).join(' ')}}`
      : invertedMoves[0].raw;

  return {
    label,
    moves: invertedMoves,
  };
}

export function invertAlgorithm(steps: MoveStep[]): MoveStep[] {
  return [...steps].reverse().map(invertMoveStep);
}

/**
 * Parses full WCA + CFOP PDF notation into an ordered sequence of MoveSteps.
 * Supports:
 * - Standard faces: R L U D F B
 * - Wide moves: Rw Lw Uw Dw Fw Bw (and r l u d f b)
 * - Slices: M E S
 * - Cube rotations: x y z
 * - Modifiers: ', 2, 2'
 * - Simultaneous layers: {U D'}, {D U'}, {U' D}, {D' U}
 * - Parenthesized triggers & repetitions: (R U R' U')3, (U R U' R')2
 */
export function parseAlgorithm(input: string): MoveStep[] {
  const text = normalizeNotationText(input);
  if (!text) return [];

  const steps: MoveStep[] = [];
  let i = 0;
  let nextGroupIndex = 0;

  const skipSpaces = () => {
    while (i < text.length && /\s/.test(text[i])) i++;
  };

  const readToken = (): string => {
    skipSpaces();
    const start = i;
    while (i < text.length && !/[\s(){}]/.test(text[i])) {
      i++;
    }
    return text.slice(start, i);
  };

  const readSimultaneous = (): MoveStep => {
    // Expects '{' at text[i]
    i++; // consume '{'
    const innerStart = i;
    const closeIdx = text.indexOf('}', innerStart);
    if (closeIdx === -1) {
      throw new Error(`Chave "{" não fechada em: "${input}"`);
    }
    const inner = text.slice(innerStart, closeIdx).trim();
    i = closeIdx + 1;

    const parts = inner.split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      throw new Error(`Bloco simultâneo vazio "{}" em: "${input}"`);
    }
    const moves = parts.map(parseAtomicMove);
    return {
      label: `{${moves.map((m) => m.raw).join(' ')}}`,
      moves,
    };
  };

  while (i < text.length) {
    skipSpaces();
    if (i >= text.length) break;

    const ch = text[i];

    if (ch === '(') {
      i++; // consume '('
      const groupSteps: MoveStep[] = [];
      while (i < text.length) {
        skipSpaces();
        if (i >= text.length) {
          throw new Error(`Parêntese "(" não fechado em: "${input}"`);
        }
        if (text[i] === ')') {
          i++; // consume ')'
          break;
        }
        if (text[i] === '{') {
          groupSteps.push(readSimultaneous());
        } else {
          const tok = readToken();
          if (tok) {
            const m = parseAtomicMove(tok);
            groupSteps.push({ label: m.raw, moves: [m] });
          }
        }
      }

      // Check for optional repetition digit right after ')', e.g. (R U R' U')3
      let repeatCount = 1;
      const numMatch = /^(\d+)/.exec(text.slice(i));
      if (numMatch) {
        repeatCount = parseInt(numMatch[1], 10);
        i += numMatch[1].length;
      }

      for (let r = 0; r < repeatCount; r++) {
        const gIdx = nextGroupIndex++;
        groupSteps.forEach((gs, idx) => {
          steps.push({
            ...gs,
            groupIndex: gIdx,
            groupStart: idx === 0,
            groupEnd: idx === groupSteps.length - 1,
            groupRepeatIndex: repeatCount > 1 ? r + 1 : undefined,
            groupRepeatTotal: repeatCount > 1 ? repeatCount : undefined,
          });
        });
      }
    } else if (ch === '{') {
      steps.push(readSimultaneous());
    } else if (ch === ')' || ch === '}') {
      throw new Error(`Delimitador inesperado "${ch}" em: "${input}"`);
    } else {
      const tok = readToken();
      if (tok) {
        const m = parseAtomicMove(tok);
        steps.push({ label: m.raw, moves: [m] });
      }
    }
  }

  return steps;
}

export function validateAlgorithm(input: string): { valid: boolean; error?: string; steps: MoveStep[] } {
  try {
    const steps = parseAlgorithm(input);
    return { valid: true, steps };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Erro desconhecido na notação',
      steps: [],
    };
  }
}

export function generateScramble(length = 20): string {
  const faces = ['R', 'L', 'U', 'D', 'F', 'B'] as const;
  const axes: Record<string, number> = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 };
  const modifiers = ['', "'", '2'];

  const result: string[] = [];
  let prevFace = '';
  let prevAxis = -1;
  let prevPrevAxis = -1;

  for (let i = 0; i < length; i++) {
    const candidates = faces.filter((f) => {
      if (f === prevFace) return false;
      // Avoid redundant sequences like R L R
      if (axes[f] === prevAxis && axes[f] === prevPrevAxis) return false;
      return true;
    });
    const face = candidates[Math.floor(Math.random() * candidates.length)];
    const mod = modifiers[Math.floor(Math.random() * modifiers.length)];
    result.push(`${face}${mod}`);
    prevPrevAxis = prevAxis;
    prevAxis = axes[face];
    prevFace = face;
  }

  return result.join(' ');
}

