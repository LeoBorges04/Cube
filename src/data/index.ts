import { CFOPCase, StageKey } from '../cube/types';
import { F2L_CASES } from './f2l';
import { OLL_CASES } from './oll';
import { PLL_CASES } from './pll';

export { F2L_CASES, OLL_CASES, PLL_CASES };

export const ALL_CASES: CFOPCase[] = [...F2L_CASES, ...OLL_CASES, ...PLL_CASES];

export const CASES_BY_STAGE: Record<StageKey, CFOPCase[]> = {
  F2L: F2L_CASES,
  OLL: OLL_CASES,
  PLL: PLL_CASES,
};

export function getCategoriesForStage(stage: StageKey): string[] {
  const seen = new Set<string>();
  for (const c of CASES_BY_STAGE[stage]) {
    seen.add(c.category);
  }
  return Array.from(seen);
}

