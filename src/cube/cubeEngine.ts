import { AtomicMove, AxisKey, ColorKey, CubieState, FaceKey, MoveStep, Vec3Tuple } from './types';
import { parseAlgorithm } from './notation';

export const FACE_NORMALS: Record<FaceKey, Vec3Tuple> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  R: [1, 0, 0],
  L: [-1, 0, 0],
};

/**
 * Standard Western color scheme with Yellow on U (top) and White on D (bottom),
 * matching CFOP solving orientation and the F2L/OLL/PLL PDFs:
 * U = Yellow, D = White, F = Blue, B = Green, R = Red, L = Orange.
 */
export const SOLVED_FACE_COLORS: Record<FaceKey, ColorKey> = {
  U: 'Y',
  D: 'W',
  F: 'B',
  B: 'G',
  R: 'R',
  L: 'O',
};

export const COLOR_HEX: Record<ColorKey, string> = {
  Y: '#facc15', // Crisp speedcube yellow
  W: '#f8fafc', // Pure white
  B: '#2563eb', // Vibrant blue
  G: '#16a34a', // Speedcube green
  R: '#dc2626', // Vibrant red
  O: '#f97316', // Bright orange
};

export const MASKED_HEX = '#2a2f3a';

export function createSolvedCube(): CubieState[] {
  const cubies: CubieState[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const stickers: Partial<Record<FaceKey, ColorKey>> = {};
        if (y === 1) stickers.U = SOLVED_FACE_COLORS.U;
        if (y === -1) stickers.D = SOLVED_FACE_COLORS.D;
        if (z === 1) stickers.F = SOLVED_FACE_COLORS.F;
        if (z === -1) stickers.B = SOLVED_FACE_COLORS.B;
        if (x === 1) stickers.R = SOLVED_FACE_COLORS.R;
        if (x === -1) stickers.L = SOLVED_FACE_COLORS.L;

        cubies.push({
          id: `${x},${y},${z}`,
          homePos: [x, y, z],
          pos: [x, y, z],
          stickers,
        });
      }
    }
  }
  return cubies;
}

export function cloneCube(cubies: CubieState[]): CubieState[] {
  return cubies.map((c) => ({
    id: c.id,
    homePos: [...c.homePos] as Vec3Tuple,
    pos: [...c.pos] as Vec3Tuple,
    stickers: { ...c.stickers },
  }));
}

/**
 * Rotates an integer 3D vector by `quarterTurns * 90°` around `axis`
 * using the standard right-hand rule:
 * - Around X (+90°): (x, y, z) -> (x, -z, y)
 * - Around Y (+90°): (x, y, z) -> (z, y, -x)
 * - Around Z (+90°): (x, y, z) -> (-y, x, z)
 */
export function rotateVec90(vec: Vec3Tuple, axis: AxisKey, quarterTurns: number): Vec3Tuple {
  const steps = ((quarterTurns % 4) + 4) % 4;
  let [x, y, z] = vec;
  for (let i = 0; i < steps; i++) {
    if (axis === 'x') {
      const ny = -z;
      const nz = y;
      y = ny;
      z = nz;
    } else if (axis === 'y') {
      const nx = z;
      const nz = -x;
      x = nx;
      z = nz;
    } else {
      const nx = -y;
      const ny = x;
      x = nx;
      y = ny;
    }
  }
  return [x || 0, y || 0, z || 0];
}

function normalToFace([x, y, z]: Vec3Tuple): FaceKey {
  if (y === 1) return 'U';
  if (y === -1) return 'D';
  if (z === 1) return 'F';
  if (z === -1) return 'B';
  if (x === 1) return 'R';
  return 'L';
}

export function applyAtomicMove(cubies: CubieState[], move: AtomicMove): CubieState[] {
  const axisIdx = move.axis === 'x' ? 0 : move.axis === 'y' ? 1 : 2;
  const layerSet = new Set(move.layers);

  return cubies.map((cubie) => {
    if (!layerSet.has(cubie.pos[axisIdx])) {
      return cubie;
    }

    const newPos = rotateVec90(cubie.pos, move.axis, move.quarterTurns);
    const newStickers: Partial<Record<FaceKey, ColorKey>> = {};

    for (const [face, color] of Object.entries(cubie.stickers) as [FaceKey, ColorKey][]) {
      const rotatedNormal = rotateVec90(FACE_NORMALS[face], move.axis, move.quarterTurns);
      newStickers[normalToFace(rotatedNormal)] = color;
    }

    return {
      ...cubie,
      pos: newPos,
      stickers: newStickers,
    };
  });
}

export function applyMoveStep(cubies: CubieState[], step: MoveStep): CubieState[] {
  let state = cubies;
  for (const m of step.moves) {
    state = applyAtomicMove(state, m);
  }
  return state;
}

export function applyMoveSteps(cubies: CubieState[], steps: MoveStep[]): CubieState[] {
  let state = cubies;
  for (const step of steps) {
    state = applyMoveStep(state, step);
  }
  return state;
}

export function applyAlgorithmString(cubies: CubieState[], notation: string): CubieState[] {
  const steps = parseAlgorithm(notation);
  return applyMoveSteps(cubies, steps);
}

/**
 * Returns a lookup map from "x,y,z" to CubieState for fast face queries.
 */
export function indexByPosition(cubies: CubieState[]): Map<string, CubieState> {
  const map = new Map<string, CubieState>();
  for (const c of cubies) {
    map.set(`${c.pos[0]},${c.pos[1]},${c.pos[2]}`, c);
  }
  return map;
}

export function getStickerAt(
  cubies: CubieState[],
  pos: Vec3Tuple,
  face: FaceKey
): ColorKey | undefined {
  const c = cubies.find(
    (item) => item.pos[0] === pos[0] && item.pos[1] === pos[1] && item.pos[2] === pos[2]
  );
  return c?.stickers[face];
}

export function getCenterColors(cubies: CubieState[]): Record<FaceKey, ColorKey> {
  const byPos = indexByPosition(cubies);
  return {
    U: byPos.get('0,1,0')!.stickers.U!,
    D: byPos.get('0,-1,0')!.stickers.D!,
    F: byPos.get('0,0,1')!.stickers.F!,
    B: byPos.get('0,0,-1')!.stickers.B!,
    R: byPos.get('1,0,0')!.stickers.R!,
    L: byPos.get('-1,0,0')!.stickers.L!,
  };
}

/**
 * Checks whether every face has all 9 stickers matching its center color.
 * Invariant to whole-cube rotations (x, y, z).
 */
export function isCubeSolved(cubies: CubieState[]): boolean {
  const centers = getCenterColors(cubies);
  for (const cubie of cubies) {
    for (const [face, color] of Object.entries(cubie.stickers) as [FaceKey, ColorKey][]) {
      if (color !== centers[face]) return false;
    }
  }
  return true;
}

/**
 * Checks whether the cube is solved up to an AUF (U, U', U2) on the yellow face.
 */
export function isCubeSolvedUpToAUF(cubies: CubieState[]): boolean {
  if (isCubeSolved(cubies)) return true;
  // Find which face currently holds the Yellow center
  const centers = getCenterColors(cubies);
  const yellowFace = (Object.entries(centers).find(([, c]) => c === 'Y')?.[0] ?? 'U') as FaceKey;
  const aufMoves = [yellowFace, `${yellowFace}'`, `${yellowFace}2`];
  for (const m of aufMoves) {
    if (isCubeSolved(applyAlgorithmString(cubies, m))) return true;
  }
  return false;
}

/**
 * Checks whether the First Two Layers (all pieces with White or middle-layer homePos, i.e. homePos[1] <= 0)
 * match their current face centers. Invariant to whole-cube rotations!
 */
export function isF2LSolved(cubies: CubieState[]): boolean {
  const centers = getCenterColors(cubies);
  for (const cubie of cubies) {
    if (cubie.homePos[1] <= 0) {
      for (const [face, color] of Object.entries(cubie.stickers) as [FaceKey, ColorKey][]) {
        if (color !== centers[face]) return false;
      }
    }
  }
  return true;
}

/**
 * Checks whether a specific F2L slot (identified by its corner+edge homePos with x,z in {-1,1})
 * is solved relative to the current face centers.
 */
export function isF2LSlotSolved(cubies: CubieState[], slotX: 1 | -1, slotZ: 1 | -1): boolean {
  const centers = getCenterColors(cubies);
  for (const cubie of cubies) {
    const [hx, hy, hz] = cubie.homePos;
    const isSlotCorner = hx === slotX && hy === -1 && hz === slotZ;
    const isSlotEdge = hx === slotX && hy === 0 && hz === slotZ;
    if (isSlotCorner || isSlotEdge) {
      for (const [face, color] of Object.entries(cubie.stickers) as [FaceKey, ColorKey][]) {
        if (color !== centers[face]) return false;
      }
    }
  }
  return true;
}

/**
 * Checks whether the White cross (4 D-layer edges) is solved relative to centers.
 */
export function isWhiteCrossSolved(cubies: CubieState[]): boolean {
  const centers = getCenterColors(cubies);
  for (const cubie of cubies) {
    const [hx, hy, hz] = cubie.homePos;
    const isCrossEdge = hy === -1 && Math.abs(hx) + Math.abs(hz) === 1;
    if (isCrossEdge) {
      for (const [face, color] of Object.entries(cubie.stickers) as [FaceKey, ColorKey][]) {
        if (color !== centers[face]) return false;
      }
    }
  }
  return true;
}

/**
 * Checks whether OLL is solved (F2L intact AND all 9 stickers on the Yellow-center face are Yellow).
 */
export function isOLLSolved(cubies: CubieState[]): boolean {
  if (!isF2LSolved(cubies)) return false;
  const centers = getCenterColors(cubies);
  const yellowFace = (Object.entries(centers).find(([, c]) => c === 'Y')?.[0] ?? 'U') as FaceKey;
  const [nx, ny, nz] = FACE_NORMALS[yellowFace];

  for (const cubie of cubies) {
    const onYellowLayer =
      (nx !== 0 && cubie.pos[0] === nx) ||
      (ny !== 0 && cubie.pos[1] === ny) ||
      (nz !== 0 && cubie.pos[2] === nz);
    if (onYellowLayer) {
      if (cubie.stickers[yellowFace] !== 'Y') return false;
    }
  }
  return true;
}

