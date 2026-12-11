import {
  applyMoveSteps,
  isCubeSolved,
  isF2LSolved,
  isOLLSolved,
  isWhiteCrossSolved,
} from '../src/cube/cubeEngine';
import { generateOfficialScramble, solveScrambleWithCFOP } from '../src/cube/cfopSolver';

const N = 100;
let failures = 0;
let totalMovesSum = 0;
let crossMovesSum = 0;
let totalTimeMs = 0;

for (let i = 0; i < N; i++) {
  const scramble = generateOfficialScramble(20);
  try {
    const res = solveScrambleWithCFOP(scramble);
    totalTimeMs += res.solveTimeMs;
    totalMovesSum += res.totalMoves;
    crossMovesSum += res.stages[0].steps.length;

    // Verify each stage checkpoint mathematically
    const afterCross = applyMoveSteps(res.scrambledState, res.allSteps.slice(0, res.stages[0].endStepIndex));
    if (!isWhiteCrossSolved(afterCross)) {
      console.error(`[FAIL #${i}] Cross not solved for scramble: ${scramble}`);
      failures++;
    }

    const f2lEnd = res.stages[4].endStepIndex;
    const afterF2L = applyMoveSteps(res.scrambledState, res.allSteps.slice(0, f2lEnd));
    if (!isF2LSolved(afterF2L)) {
      console.error(`[FAIL #${i}] F2L not solved for scramble: ${scramble}`);
      failures++;
    }

    const ollEnd = res.stages[5].endStepIndex;
    const afterOLL = applyMoveSteps(res.scrambledState, res.allSteps.slice(0, ollEnd));
    if (!isOLLSolved(afterOLL)) {
      console.error(`[FAIL #${i}] OLL not solved for scramble: ${scramble}`);
      failures++;
    }

    const finalState = applyMoveSteps(res.scrambledState, res.allSteps);
    if (!isCubeSolved(finalState)) {
      console.error(`[FAIL #${i}] Cube not solved at end for scramble: ${scramble}`);
      failures++;
    }
  } catch (err) {
    console.error(`[ERROR #${i}] Scramble: ${scramble}`, err);
    failures++;
  }
}

console.log(`=== CFOP Solver Stress Test (${N} scrambles oficiais) ===`);
console.log(`Sucessos: ${N - failures} / ${N}`);
console.log(`Média Cruz: ${(crossMovesSum / N).toFixed(2)} mov`);
console.log(`Média Solve CFOP: ${(totalMovesSum / N).toFixed(1)} mov (HTM)`);
console.log(`Tempo médio (incl. init): ${(totalTimeMs / N).toFixed(1)} ms/solve`);

process.exit(failures > 0 ? 1 : 0);

