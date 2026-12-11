import {
  applyAlgorithmString,
  applyMoveSteps,
  createSolvedCube,
  isCubeSolved,
  isCubeSolvedUpToAUF,
  isF2LSolved,
  isF2LSlotSolved,
  isOLLSolved,
  isWhiteCrossSolved,
} from '../src/cube/cubeEngine';
import { invertAlgorithm, parseAlgorithm } from '../src/cube/notation';
import { F2L_CASES, OLL_CASES, PLL_CASES } from '../src/data';

let failures = 0;

function checkPLL() {
  console.log(`\n=== Verificando PLL (${PLL_CASES.length} casos) ===`);
  for (const c of PLL_CASES) {
    const solved = createSolvedCube();
    const afterSetup = applyAlgorithmString(solved, c.setup);
    if (!isOLLSolved(afterSetup)) {
      console.error(`[PLL SETUP FAIL] ${c.id} (${c.code}): setup "${c.setup}" não manteve OLL/F2L resolvido`);
      failures++;
    }
    if (isCubeSolvedUpToAUF(afterSetup)) {
      console.error(`[PLL SETUP TRIVIAL] ${c.id} (${c.code}): setup deixou cubo já resolvido!`);
      failures++;
    }
    for (const alg of c.algorithms) {
      const afterAlg = applyAlgorithmString(afterSetup, alg.notation);
      if (!isCubeSolvedUpToAUF(afterAlg)) {
        console.error(`[PLL ALG FAIL] ${c.id} (${c.code}): alg "${alg.notation}" não resolveu após setup "${c.setup}"`);
        failures++;
      }
    }
  }
}

function checkOLL() {
  console.log(`\n=== Verificando OLL (${OLL_CASES.length} casos) ===`);
  for (const c of OLL_CASES) {
    const solved = createSolvedCube();
    const afterSetup = applyAlgorithmString(solved, c.setup);
    if (!isF2LSolved(afterSetup)) {
      console.error(`[OLL SETUP FAIL] ${c.id} (${c.code}): setup "${c.setup}" quebrou F2L`);
      failures++;
    }
    if (isOLLSolved(afterSetup)) {
      console.error(`[OLL SETUP TRIVIAL] ${c.id} (${c.code}): setup deixou OLL já resolvido!`);
      failures++;
    }
    for (const alg of c.algorithms) {
      const afterAlg = applyAlgorithmString(afterSetup, alg.notation);
      if (!isOLLSolved(afterAlg)) {
        console.error(`[OLL ALG FAIL] ${c.id} (${c.code}): alg "${alg.notation}" não resolveu OLL após setup "${c.setup}"`);
        failures++;
      }
    }
  }
}

function checkF2L() {
  console.log(`\n=== Verificando F2L (${F2L_CASES.length} casos) ===`);
  const slots: [1 | -1, 1 | -1][] = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  for (const c of F2L_CASES) {
    const solved = createSolvedCube();
    const afterSetup = applyAlgorithmString(solved, c.setup);
    if (!isWhiteCrossSolved(afterSetup)) {
      console.error(`[F2L SETUP CROSS FAIL] ${c.id} (${c.code}): setup "${c.setup}" quebrou a cruz branca`);
      failures++;
    }
    const unsolvedSlots = slots.filter(([sx, sz]) => !isF2LSlotSolved(afterSetup, sx, sz));
    if (unsolvedSlots.length !== 1) {
      console.error(
        `[F2L SETUP SLOTS FAIL] ${c.id} (${c.code}): esperava 1 slot não resolvido, encontrou ${unsolvedSlots.length} (setup: "${c.setup}")`
      );
      failures++;
      continue;
    }
    const [targetX, targetZ] = unsolvedSlots[0];
    for (const alg of c.algorithms) {
      const afterAlg = applyAlgorithmString(afterSetup, alg.notation);
      if (alg.affectsOtherSlots) {
        if (!isWhiteCrossSolved(afterAlg) || !isF2LSlotSolved(afterAlg, targetX, targetZ)) {
          console.error(
            `[F2L ALG* FAIL] ${c.id} (${c.code}): alg* "${alg.notation}" não resolveu o slot alvo após setup "${c.setup}"`
          );
          failures++;
        }
      } else {
        if (!isF2LSolved(afterAlg)) {
          console.error(
            `[F2L ALG FAIL] ${c.id} (${c.code}): alg "${alg.notation}" não resolveu F2L após setup "${c.setup}"`
          );
          failures++;
        }
      }
    }
  }
}

// Also verify parser & exact inverse round-trip on every single string
for (const c of [...F2L_CASES, ...OLL_CASES, ...PLL_CASES]) {
  const setupSteps = parseAlgorithm(c.setup);
  const setupRoundTrip = applyMoveSteps(
    applyMoveSteps(createSolvedCube(), setupSteps),
    invertAlgorithm(setupSteps)
  );
  if (!isCubeSolved(setupRoundTrip)) {
    console.error(`[INVERSE FAIL] ${c.id} setup round-trip failed`);
    failures++;
  }
  for (const a of c.algorithms) {
    const algSteps = parseAlgorithm(a.notation);
    const algRoundTrip = applyMoveSteps(
      applyMoveSteps(createSolvedCube(), algSteps),
      invertAlgorithm(algSteps)
    );
    if (!isCubeSolved(algRoundTrip)) {
      console.error(`[INVERSE FAIL] ${c.id} alg "${a.notation}" round-trip failed`);
      failures++;
    }
  }
}

checkF2L();
checkOLL();
checkPLL();

console.log(`\nResumo: ${F2L_CASES.length + OLL_CASES.length + PLL_CASES.length} casos verificados, ${failures} falha(s).`);
process.exit(failures > 0 ? 1 : 0);

