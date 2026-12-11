export type FaceKey = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';

export type ColorKey = 'Y' | 'W' | 'B' | 'G' | 'R' | 'O';

export type StageKey = 'F2L' | 'OLL' | 'PLL';

export type AxisKey = 'x' | 'y' | 'z';

export type Vec3Tuple = [number, number, number];

export interface CubieState {
  /** Stable piece identity from solved state, e.g. "1,-1,1" */
  id: string;
  /** Original solved position in {-1, 0, 1}^3 */
  homePos: Vec3Tuple;
  /** Current position in {-1, 0, 1}^3 */
  pos: Vec3Tuple;
  /** Current sticker colors facing world directions */
  stickers: Partial<Record<FaceKey, ColorKey>>;
}

export type BaseMove =
  | 'R' | 'L' | 'U' | 'D' | 'F' | 'B'
  | 'Rw' | 'Lw' | 'Uw' | 'Dw' | 'Fw' | 'Bw'
  | 'M' | 'E' | 'S'
  | 'x' | 'y' | 'z';

export interface AtomicMove {
  /** Normalized move text, e.g. "R", "U'", "U2'", "Rw", "M2'" */
  raw: string;
  base: BaseMove;
  axis: AxisKey;
  /** Which coordinate values along `axis` rotate (-1, 0, 1) */
  layers: number[];
  /**
   * Number of 90-degree turns (positive = +90 deg around axis in right-handed coords,
   * negative = -90 deg around axis).
   * Note: +2 and -2 produce identical cube state, but preserve clockwise vs
   * counter-clockwise animation direction for PDF notations like U2' and R2'!
   */
  quarterTurns: number;
}

export interface MoveStep {
  /** Display token for this step, e.g. "R", "U2'", "{U D'}" */
  label: string;
  /** One move normally, or two simultaneous moves for {U D'} etc. */
  moves: AtomicMove[];
  /** Optional trigger group index (inside parentheses) for UI highlighting */
  groupIndex?: number;
  /** Whether this step starts a trigger group '(' */
  groupStart?: boolean;
  /** Whether this step ends a trigger group ')' */
  groupEnd?: boolean;
  /** Repetition count label if end of a repeated group like (...)3 */
  groupRepeatIndex?: number;
  groupRepeatTotal?: number;
}

export interface AlgorithmEntry {
  notation: string;
  isMain?: boolean;
  affectsOtherSlots?: boolean;
  note?: string;
}

export interface CFOPCase {
  id: string;
  stage: StageKey;
  code: string;
  name: string;
  category: string;
  setup: string;
  algorithms: AlgorithmEntry[];
}

export type MaskMode = 'pdf' | 'full';

