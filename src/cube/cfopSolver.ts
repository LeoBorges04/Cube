import {
  applyAlgorithmString,
  applyMoveSteps,
  createSolvedCube,
  getCenterColors,
  indexByPosition,
  isCubeSolved,
  isCubeSolvedUpToAUF,
  isF2LSolved,
  isF2LSlotSolved,
  isOLLSolved,
  isWhiteCrossSolved,
} from './cubeEngine';
import { generateScramble, parseAlgorithm } from './notation';
import { ColorKey, CubieState, FaceKey, MoveStep } from './types';
import { F2L_CASES, OLL_CASES, PLL_CASES } from '../data';

export type CfopStageType = 'CROSS' | 'F2L' | 'OLL' | 'PLL';

export interface CfopSolveStage {
  id: string;
  stage: CfopStageType;
  title: string;
  subtitle: string;
  caseId?: string;
  caseCode?: string;
  notation: string;
  steps: MoveStep[];
  /** Start step index inside the full combined solveSteps array */
  startStepIndex: number;
  /** Exclusive end step index inside the full combined solveSteps array */
  endStepIndex: number;
  skipped?: boolean;
}

export interface CfopSolveResult {
  scramble: string;
  scrambleSteps: MoveStep[];
  scrambledState: CubieState[];
  stages: CfopSolveStage[];
  allSteps: MoveStep[];
  totalMoves: number;
  solveTimeMs: number;
}

// ============================================================================
// 1. OPTIMAL WHITE CROSS SOLVER (Bidirectional BFS — Guaranteed <= 8 moves!)
// ============================================================================

const HTM_MOVES = [
  'U', "U'", 'U2',
  'D', "D'", 'D2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'F', "F'", 'F2',
  'B', "B'", 'B2',
] as const;

const MOVE_AXIS_ID: Record<string, number> = {
  U: 0, D: 0,
  R: 1, L: 1,
  F: 2, B: 2,
};

const MOVE_FACE_ID: Record<string, number> = {
  U: 0, D: 1, R: 2, L: 3, F: 4, B: 5,
};

const INVERSE_MOVE: Record<string, string> = {
  U: "U'", "U'": 'U', U2: 'U2',
  D: "D'", "D'": 'D', D2: 'D2',
  R: "R'", "R'": 'R', R2: 'R2',
  L: "L'", "L'": 'L', L2: 'L2',
  F: "F'", "F'": 'F', F2: 'F2',
  B: "B'", "B'": 'B', B2: 'B2',
};

/**
 * 12 edge positions in fixed order:
 * 0: DF (0,-1,1), 1: DR (1,-1,0), 2: DB (0,-1,-1), 3: DL (-1,-1,0)
 * 4: UF (0,1,1),  5: UR (1,1,0),  6: UB (0,1,-1),  7: UL (-1,1,0)
 * 8: FR (1,0,1),  9: FL (-1,0,1), 10: BR (1,0,-1), 11: BL (-1,0,-1)
 *
 * Each edge slot has a primary face (for orientation 0) and secondary face (orientation 1).
 * The 4 white cross edges have homePos 0, 1, 2, 3 (White on D, primary face = D -> ori 0).
 */
const EDGE_SLOTS: { pos: [number, number, number]; primary: FaceKey; secondary: FaceKey }[] = [
  { pos: [0, -1, 1], primary: 'D', secondary: 'F' },   // 0: DF (White-Blue)
  { pos: [1, -1, 0], primary: 'D', secondary: 'R' },   // 1: DR (White-Red)
  { pos: [0, -1, -1], primary: 'D', secondary: 'B' },  // 2: DB (White-Green)
  { pos: [-1, -1, 0], primary: 'D', secondary: 'L' },  // 3: DL (White-Orange)
  { pos: [0, 1, 1], primary: 'U', secondary: 'F' },    // 4: UF
  { pos: [1, 1, 0], primary: 'U', secondary: 'R' },    // 5: UR
  { pos: [0, 1, -1], primary: 'U', secondary: 'B' },   // 6: UB
  { pos: [-1, 1, 0], primary: 'U', secondary: 'L' },   // 7: UL
  { pos: [1, 0, 1], primary: 'F', secondary: 'R' },    // 8: FR
  { pos: [-1, 0, 1], primary: 'F', secondary: 'L' },   // 9: FL
  { pos: [1, 0, -1], primary: 'B', secondary: 'R' },   // 10: BR
  { pos: [-1, 0, -1], primary: 'B', secondary: 'L' },  // 11: BL
];

const WHITE_CROSS_IDS = ['0,-1,1', '1,-1,0', '0,-1,-1', '-1,-1,0'] as const;

// Precomputed 18 × 24 edge transition table: EDGE_TRANS[moveIdx][edgeState] -> nextEdgeState (0..23)
let EDGE_TRANS: Uint8Array[] | null = null;
// Cached depth-4 table from solved cross: crossKey -> sequence of move indices (packed)
let SOLVED_CROSS_TABLE: Map<number, number[]> | null = null;

function encodeEdgeState(posIdx: number, ori: number): number {
  return posIdx * 2 + ori;
}

function encodeCrossKey(e0: number, e1: number, e2: number, e3: number): number {
  return ((e0 * 24 + e1) * 24 + e2) * 24 + e3;
}

function extractCrossEdges(cubies: CubieState[]): [number, number, number, number] {
  const result: [number, number, number, number] = [0, 2, 4, 6];
  for (let w = 0; w < 4; w++) {
    const cubie = cubies.find((c) => c.id === WHITE_CROSS_IDS[w])!;
    const slotIdx = EDGE_SLOTS.findIndex(
      (s) => s.pos[0] === cubie.pos[0] && s.pos[1] === cubie.pos[1] && s.pos[2] === cubie.pos[2]
    );
    const slot = EDGE_SLOTS[slotIdx];
    const ori = cubie.stickers[slot.primary] === 'W' ? 0 : 1;
    result[w] = encodeEdgeState(slotIdx, ori);
  }
  return result;
}

function initCrossTables() {
  if (EDGE_TRANS && SOLVED_CROSS_TABLE) return;

  // Build exact 18 x 24 transition table directly from our verified cubeEngine!
  const solved = createSolvedCube();
  const trans: Uint8Array[] = [];

  for (let m = 0; m < HTM_MOVES.length; m++) {
    const moveName = HTM_MOVES[m];
    const row = new Uint8Array(24);
    const movedCube = applyAlgorithmString(solved, moveName);
    const byPos = indexByPosition(movedCube);

    // For each destination slot, find which original slot moved there & whether orientation flipped
    for (let srcIdx = 0; srcIdx < 12; srcIdx++) {
      const srcSlot = EDGE_SLOTS[srcIdx];
      const srcId = `${srcSlot.pos[0]},${srcSlot.pos[1]},${srcSlot.pos[2]}`;
      // Find where srcId ended up in movedCube
      let dstIdx = -1;
      for (let d = 0; d < 12; d++) {
        const dp = EDGE_SLOTS[d].pos;
        const c = byPos.get(`${dp[0]},${dp[1]},${dp[2]}`);
        if (c && c.id === srcId) {
          dstIdx = d;
          break;
        }
      }
      const dstSlot = EDGE_SLOTS[dstIdx];
      const origCubie = solved.find((c) => c.id === srcId)!;
      const movedCubie = movedCube.find((c) => c.id === srcId)!;
      const origPrimaryColor = origCubie.stickers[srcSlot.primary];
      const flipped = movedCubie.stickers[dstSlot.primary] !== origPrimaryColor ? 1 : 0;

      row[srcIdx * 2 + 0] = dstIdx * 2 + flipped;
      row[srcIdx * 2 + 1] = dstIdx * 2 + (1 - flipped);
    }
    trans.push(row);
  }

  EDGE_TRANS = trans;

  // Precompute BFS up to depth 4 from solved cross (0, 2, 4, 6)
  const solvedKey = encodeCrossKey(0, 2, 4, 6);
  const table = new Map<number, number[]>();
  table.set(solvedKey, []);

  interface Node {
    e0: number;
    e1: number;
    e2: number;
    e3: number;
    lastFace: number;
    lastAxis: number;
    path: number[];
  }

  let frontier: Node[] = [{ e0: 0, e1: 2, e2: 4, e3: 6, lastFace: -1, lastAxis: -1, path: [] }];

  for (let depth = 0; depth < 4; depth++) {
    const nextFrontier: Node[] = [];
    for (const node of frontier) {
      for (let m = 0; m < HTM_MOVES.length; m++) {
        const face = MOVE_FACE_ID[HTM_MOVES[m][0]];
        const axis = MOVE_AXIS_ID[HTM_MOVES[m][0]];
        if (face === node.lastFace) continue;
        // Canonical ordering for opposite faces on the same axis (e.g. U then D, skip D then U)
        if (axis === node.lastAxis && face < node.lastFace) continue;

        const t = trans[m];
        const ne0 = t[node.e0];
        const ne1 = t[node.e1];
        const ne2 = t[node.e2];
        const ne3 = t[node.e3];
        const key = encodeCrossKey(ne0, ne1, ne2, ne3);

        if (!table.has(key)) {
          const nextPath = [...node.path, m];
          table.set(key, nextPath);
          if (depth < 3) {
            nextFrontier.push({
              e0: ne0,
              e1: ne1,
              e2: ne2,
              e3: ne3,
              lastFace: face,
              lastAxis: axis,
              path: nextPath,
            });
          }
        }
      }
    }
    frontier = nextFrontier;
  }

  SOLVED_CROSS_TABLE = table;
}

function solveWhiteCross(cubies: CubieState[]): string[] {
  initCrossTables();
  const trans = EDGE_TRANS!;
  const solvedTable = SOLVED_CROSS_TABLE!;

  const [s0, s1, s2, s3] = extractCrossEdges(cubies);
  const startKey = encodeCrossKey(s0, s1, s2, s3);

  const combine = (fwd: number[], bwdFromSolved: number[]): string[] => {
    const fwdMoves = fwd.map((idx) => HTM_MOVES[idx]);
    const bwdMoves = [...bwdFromSolved].reverse().map((idx) => INVERSE_MOVE[HTM_MOVES[idx]]);
    return [...fwdMoves, ...bwdMoves];
  };

  const directHit = solvedTable.get(startKey);
  if (directHit) {
    return combine([], directHit);
  }

  interface Node {
    e0: number;
    e1: number;
    e2: number;
    e3: number;
    lastFace: number;
    lastAxis: number;
    path: number[];
  }

  const visited = new Set<number>([startKey]);
  let frontier: Node[] = [{ e0: s0, e1: s1, e2: s2, e3: s3, lastFace: -1, lastAxis: -1, path: [] }];

  for (let depth = 0; depth < 4; depth++) {
    const nextFrontier: Node[] = [];
    for (const node of frontier) {
      for (let m = 0; m < HTM_MOVES.length; m++) {
        const face = MOVE_FACE_ID[HTM_MOVES[m][0]];
        const axis = MOVE_AXIS_ID[HTM_MOVES[m][0]];
        if (face === node.lastFace) continue;
        if (axis === node.lastAxis && face < node.lastFace) continue;

        const t = trans[m];
        const ne0 = t[node.e0];
        const ne1 = t[node.e1];
        const ne2 = t[node.e2];
        const ne3 = t[node.e3];
        const key = encodeCrossKey(ne0, ne1, ne2, ne3);

        const hit = solvedTable.get(key);
        if (hit) {
          return combine([...node.path, m], hit);
        }

        if (!visited.has(key) && depth < 3) {
          visited.add(key);
          nextFrontier.push({
            e0: ne0,
            e1: ne1,
            e2: ne2,
            e3: ne3,
            lastFace: face,
            lastAxis: axis,
            path: [...node.path, m],
          });
        }
      }
    }
    frontier = nextFrontier;
  }

  return [];
}

// ============================================================================
// 2. F2L SOLVER (4 Pairs using the 41 PDF cases!)
// ============================================================================

interface SlotInfo {
  x: 1 | -1;
  z: 1 | -1;
  label: string;
  cornerId: string;
  edgeId: string;
}

const F2L_SLOTS: SlotInfo[] = [
  { x: 1, z: 1, label: 'Branco • Azul • Vermelho', cornerId: '1,-1,1', edgeId: '1,0,1' },
  { x: 1, z: -1, label: 'Branco • Vermelho • Verde', cornerId: '1,-1,-1', edgeId: '1,0,-1' },
  { x: -1, z: -1, label: 'Branco • Verde • Laranja', cornerId: '-1,-1,-1', edgeId: '-1,0,-1' },
  { x: -1, z: 1, label: 'Branco • Laranja • Azul', cornerId: '-1,-1,1', edgeId: '-1,0,1' },
];

const Y_ROTATIONS = ['', 'y', 'y2', "y'"] as const;
const AUF_OPTIONS = ['', 'U', "U'", 'U2'] as const;

// Pre-parse main algorithms once for instant (<35ms) CFOP solving
const PARSED_F2L = F2L_CASES.map((c) => ({
  c,
  mainAlg: c.algorithms[0].notation,
  steps: parseAlgorithm(c.algorithms[0].notation),
}));

const PARSED_OLL = OLL_CASES.map((c) => ({
  c,
  mainAlg: c.algorithms[0].notation,
  steps: parseAlgorithm(c.algorithms[0].notation),
}));

const PARSED_PLL = PLL_CASES.map((c) => ({
  c,
  mainAlg: c.algorithms[0].notation,
  steps: parseAlgorithm(c.algorithms[0].notation),
}));

const PARSED_AUF: Record<string, MoveStep[]> = {
  '': [],
  U: parseAlgorithm('U'),
  "U'": parseAlgorithm("U'"),
  U2: parseAlgorithm('U2'),
};

/**
 * Given current cube state (with White on D), returns which y-rotation brings the target
 * slot's current F-R centers to the Front-Right (x=+1, z=+1) position.
 */
function findYRotationForSlot(state: CubieState[], slot: SlotInfo): string {
  // Determine which two side colors belong to this slot
  const cornerHome = createSolvedCube().find((c) => c.id === slot.cornerId)!;
  const slotColors = new Set<ColorKey>(
    (Object.values(cornerHome.stickers) as ColorKey[]).filter((c) => c !== 'W')
  );

  for (const rot of Y_ROTATIONS) {
    const rotated = rot ? applyAlgorithmString(state, rot) : state;
    const centers = getCenterColors(rotated);
    if (slotColors.has(centers.F) && slotColors.has(centers.R)) {
      return rot;
    }
  }
  return '';
}

/**
 * Checks whether a cubie (by home id) is currently in the U layer (y === 1)
 * OR in the Front-Right slot (x === 1 && z === 1).
 */
function isPieceInUOrFR(state: CubieState[], pieceId: string): boolean {
  const c = state.find((item) => item.id === pieceId)!;
  if (c.pos[1] === 1) return true;
  return c.pos[0] === 1 && c.pos[2] === 1;
}

/**
 * Extracts a piece trapped in one of the other 3 lower/middle slots (FL, BR, BL)
 * up into the U layer without disturbing the White cross or already-solved slots.
 */
function extractTrappedPieceToU(state: CubieState[], pieceId: string): string | null {
  const c = state.find((item) => item.id === pieceId)!;
  const [px, py, pz] = c.pos;
  if (py === 1 || (px === 1 && pz === 1)) return null;

  // Candidate 3-move extractions for each of the 3 non-FR slots:
  // FL (-1, *, 1): L' U' L or L' U L
  // BR (1, *, -1): R' U R or R' U' R
  // BL (-1, *, -1): L U' L' or L U L'
  let candidates: string[] = [];
  if (px === -1 && pz === 1) {
    candidates = ["L' U' L", "L' U L", "L' U2 L"];
  } else if (px === 1 && pz === -1) {
    candidates = ["R' U R", "R' U' R", "R' U2 R"];
  } else if (px === -1 && pz === -1) {
    candidates = ["L U' L'", "L U L'", "L U2 L'"];
  }

  for (const seq of candidates) {
    const next = applyAlgorithmString(state, seq);
    if (isWhiteCrossSolved(next) && next.find((item) => item.id === pieceId)!.pos[1] === 1) {
      return seq;
    }
  }
  return candidates[0] ?? null;
}

/**
 * Preserves previously solved slots and checks if solving the target slot leaves
 * cross + previously solved slots + target slot all solved.
 */
function checkSlotsPreserved(
  state: CubieState[],
  solvedSlots: SlotInfo[],
  targetSlot: SlotInfo
): boolean {
  if (!isWhiteCrossSolved(state)) return false;
  if (!isF2LSlotSolved(state, targetSlot.x, targetSlot.z)) return false;
  for (const s of solvedSlots) {
    if (!isF2LSlotSolved(state, s.x, s.z)) return false;
  }
  return true;
}

interface F2LPairSolution {
  slot: SlotInfo;
  caseId?: string;
  caseCode: string;
  notation: string;
  steps: MoveStep[];
  nextState: CubieState[];
  skipped: boolean;
}

function solveSingleF2LPair(
  initialState: CubieState[],
  slot: SlotInfo,
  alreadySolved: SlotInfo[]
): F2LPairSolution {
  if (isF2LSlotSolved(initialState, slot.x, slot.z)) {
    return {
      slot,
      caseCode: 'Já encaixado',
      notation: '',
      steps: [],
      nextState: initialState,
      skipped: true,
    };
  }

  const parts: string[] = [];
  let cur = initialState;

  // 1. Rotate cube around Y so target slot is in Front-Right (FR)
  const yRot = findYRotationForSlot(cur, slot);
  if (yRot) {
    parts.push(yRot);
    cur = applyAlgorithmString(cur, yRot);
  }

  // 2. If either corner or edge is trapped in another slot (FL / BR / BL), pop it up to U
  for (let guard = 0; guard < 3; guard++) {
    const cornerOk = isPieceInUOrFR(cur, slot.cornerId);
    const edgeOk = isPieceInUOrFR(cur, slot.edgeId);
    if (cornerOk && edgeOk) break;

    const trappedId = !cornerOk ? slot.cornerId : slot.edgeId;
    const extract = extractTrappedPieceToU(cur, trappedId);
    if (!extract) break;
    parts.push(extract);
    cur = applyAlgorithmString(cur, extract);
  }

  // 3. Match exact case among the 41 PDF F2L cases (with optional U AUF)
  let bestMatch: {
    caseId: string;
    caseCode: string;
    algText: string;
    nextState: CubieState[];
    len: number;
  } | null = null;

  for (const auf of AUF_OPTIONS) {
    const withAuf = auf ? applyMoveSteps(cur, PARSED_AUF[auf]) : cur;
    const aufLen = auf ? 1 : 0;
    for (const item of PARSED_F2L) {
      const after = applyMoveSteps(withAuf, item.steps);
      if (checkSlotsPreserved(after, alreadySolved, slot)) {
        const len = aufLen + item.steps.length;
        if (!bestMatch || len < bestMatch.len) {
          bestMatch = {
            caseId: item.c.id,
            caseCode: item.c.code,
            algText: auf ? `${auf} ${item.mainAlg}` : item.mainAlg,
            nextState: after,
            len,
          };
        }
      }
    }
  }

  if (!bestMatch) {
    throw new Error(`Não foi possível encontrar caso F2L para o slot ${slot.label}`);
  }

  parts.push(bestMatch.algText);
  const fullNotation = parts.join(' ').trim();
  const steps = parseAlgorithm(fullNotation);

  return {
    slot,
    caseId: bestMatch.caseId,
    caseCode: bestMatch.caseCode,
    notation: fullNotation,
    steps,
    nextState: bestMatch.nextState,
    skipped: false,
  };
}

// ============================================================================
// 3. OLL & PLL SOLVERS (Using the 57 OLL & 21 PLL PDF cases!)
// ============================================================================

function solveOLLStage(state: CubieState[]): {
  caseId?: string;
  caseCode: string;
  caseName: string;
  notation: string;
  steps: MoveStep[];
  nextState: CubieState[];
  skipped: boolean;
} {
  if (isOLLSolved(state)) {
    return {
      caseCode: 'OLL Skip',
      caseName: 'Face amarela já orientada!',
      notation: '',
      steps: [],
      nextState: state,
      skipped: true,
    };
  }

  for (const auf of AUF_OPTIONS) {
    const withAuf = auf ? applyMoveSteps(state, PARSED_AUF[auf]) : state;
    for (const item of PARSED_OLL) {
      const after = applyMoveSteps(withAuf, item.steps);
      if (isOLLSolved(after)) {
        const notation = auf ? `${auf} ${item.mainAlg}` : item.mainAlg;
        return {
          caseId: item.c.id,
          caseCode: item.c.code,
          caseName: item.c.name,
          notation,
          steps: auf ? [...PARSED_AUF[auf], ...item.steps] : item.steps,
          nextState: after,
          skipped: false,
        };
      }
    }
  }

  throw new Error('Não foi possível identificar o caso de OLL.');
}

function findPostAufMove(state: CubieState[]): string {
  if (isCubeSolved(state)) return '';
  const centers = getCenterColors(state);
  const yellowFace = Object.entries(centers).find(([, col]) => col === 'Y')?.[0] ?? 'U';
  for (const suffix of ['', "'", '2']) {
    const move = `${yellowFace}${suffix}`;
    if (isCubeSolved(applyAlgorithmString(state, move))) {
      return move;
    }
  }
  return '';
}

function solvePLLStage(state: CubieState[]): {
  caseId?: string;
  caseCode: string;
  caseName: string;
  notation: string;
  steps: MoveStep[];
  nextState: CubieState[];
  skipped: boolean;
} {
  if (isCubeSolvedUpToAUF(state)) {
    const postAuf = findPostAufMove(state);
    const nextState = postAuf ? applyAlgorithmString(state, postAuf) : state;
    return {
      caseCode: 'PLL Skip',
      caseName: postAuf ? `PLL Skip (AUF final: ${postAuf})` : 'Cubo já finalizado!',
      notation: postAuf,
      steps: postAuf ? parseAlgorithm(postAuf) : [],
      nextState,
      skipped: !postAuf,
    };
  }

  for (const auf of AUF_OPTIONS) {
    const withAuf = auf ? applyMoveSteps(state, PARSED_AUF[auf]) : state;
    for (const item of PARSED_PLL) {
      const afterMain = applyMoveSteps(withAuf, item.steps);
      if (isCubeSolvedUpToAUF(afterMain)) {
        const postAuf = findPostAufMove(afterMain);
        const parts = [auf, item.mainAlg, postAuf].filter(Boolean);
        const notation = parts.join(' ');
        const finalState = postAuf ? applyAlgorithmString(afterMain, postAuf) : afterMain;
        return {
          caseId: item.c.id,
          caseCode: item.c.code,
          caseName: item.c.name,
          notation,
          steps: parseAlgorithm(notation),
          nextState: finalState,
          skipped: false,
        };
      }
    }
  }

  throw new Error('Não foi possível identificar o caso de PLL.');
}

// ============================================================================
// 4. PUBLIC API: Official WCA Scramble + Complete CFOP Solve Pipeline
// ============================================================================

/**
 * Generates an official-style WCA 3x3 scramble (20 moves, no consecutive same face,
 * no redundant opposite-axis moves like R L R).
 */
export function generateOfficialScramble(length = 20): string {
  return generateScramble(length);
}

/**
 * Solves any 3x3 scramble step-by-step using genuine CFOP:
 * 1. Optimal White Cross (<= 8 moves)
 * 2. 4 F2L Pairs (matching the 41 PDF F2L cases)
 * 3. OLL (matching the 57 PDF OLL cases)
 * 4. PLL + final AUF (matching the 21 PDF PLL cases)
 */
export function solveScrambleWithCFOP(scramble: string): CfopSolveResult {
  const t0 = performance.now();

  const scrambleSteps = parseAlgorithm(scramble);
  const scrambledState = applyMoveSteps(createSolvedCube(), scrambleSteps);

  const stages: CfopSolveStage[] = [];
  const allSteps: MoveStep[] = [];
  let curState = scrambledState;

  const pushStage = (
    id: string,
    stage: CfopStageType,
    title: string,
    subtitle: string,
    notation: string,
    steps: MoveStep[],
    extra?: { caseId?: string; caseCode?: string; skipped?: boolean }
  ) => {
    const startStepIndex = allSteps.length;
    allSteps.push(...steps);
    const endStepIndex = allSteps.length;
    stages.push({
      id,
      stage,
      title,
      subtitle,
      notation,
      steps,
      startStepIndex,
      endStepIndex,
      ...extra,
    });
  };

  // --- STAGE 1: CROSS ---
  const crossMoves = solveWhiteCross(curState);
  const crossNotation = crossMoves.join(' ');
  const crossSteps = crossNotation ? parseAlgorithm(crossNotation) : [];
  curState = applyMoveSteps(curState, crossSteps);
  pushStage(
    'cfop-cross',
    'CROSS',
    '1. Cruz Branca (Cross)',
    crossSteps.length === 0 ? 'Cruz branca já resolvida!' : `Solução ótima em ${crossSteps.length} movimentos`,
    crossNotation,
    crossSteps,
    { skipped: crossSteps.length === 0 }
  );

  // --- STAGE 2: F2L (4 PAIRS) ---
  // Pick the easiest/shortest unsolved slot greedily at each step (just like a real CFOP solver!)
  const remainingSlots = [...F2L_SLOTS];
  const solvedSlots: SlotInfo[] = [];

  for (let pairNum = 1; pairNum <= 4; pairNum++) {
    // First pick any already-solved slots automatically
    const alreadyDoneIdx = remainingSlots.findIndex((s) => isF2LSlotSolved(curState, s.x, s.z));
    let chosen: F2LPairSolution;
    let chosenIdx: number;

    if (alreadyDoneIdx !== -1) {
      chosenIdx = alreadyDoneIdx;
      chosen = solveSingleF2LPair(curState, remainingSlots[alreadyDoneIdx], solvedSlots);
    } else {
      let bestSol: F2LPairSolution | null = null;
      let bestIdx = 0;
      for (let i = 0; i < remainingSlots.length; i++) {
        const candidate = solveSingleF2LPair(curState, remainingSlots[i], solvedSlots);
        if (!bestSol || candidate.steps.length < bestSol.steps.length) {
          bestSol = candidate;
          bestIdx = i;
        }
      }
      chosen = bestSol!;
      chosenIdx = bestIdx;
    }

    const [slot] = remainingSlots.splice(chosenIdx, 1);
    solvedSlots.push(slot);
    curState = chosen.nextState;

    pushStage(
      `cfop-f2l-${pairNum}`,
      'F2L',
      `2.${pairNum} F2L — Par ${pairNum}`,
      `${slot.label} • ${chosen.caseCode}`,
      chosen.notation,
      chosen.steps,
      { caseId: chosen.caseId, caseCode: chosen.caseCode, skipped: chosen.skipped }
    );
  }

  // --- STAGE 3: OLL ---
  const ollSol = solveOLLStage(curState);
  curState = ollSol.nextState;
  pushStage(
    'cfop-oll',
    'OLL',
    '3. OLL (Orientação da Última Camada)',
    `${ollSol.caseCode} — ${ollSol.caseName}`,
    ollSol.notation,
    ollSol.steps,
    { caseId: ollSol.caseId, caseCode: ollSol.caseCode, skipped: ollSol.skipped }
  );

  // --- STAGE 4: PLL + AUF ---
  const pllSol = solvePLLStage(curState);
  curState = pllSol.nextState;
  pushStage(
    'cfop-pll',
    'PLL',
    '4. PLL (Permutação da Última Camada)',
    `${pllSol.caseCode} — ${pllSol.caseName}`,
    pllSol.notation,
    pllSol.steps,
    { caseId: pllSol.caseId, caseCode: pllSol.caseCode, skipped: pllSol.skipped }
  );

  // Count non-rotation moves (HTM)
  const totalMoves = allSteps.filter(
    (st) => !st.moves.every((m) => m.base === 'x' || m.base === 'y' || m.base === 'z')
  ).length;

  return {
    scramble,
    scrambleSteps,
    scrambledState,
    stages,
    allSteps,
    totalMoves,
    solveTimeMs: Math.round(performance.now() - t0),
  };
}
