import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyAlgorithmString,
  applyMoveStep,
  applyMoveSteps,
  createSolvedCube,
  getCenterColors,
  isCubeSolved,
  isCubeSolvedUpToAUF,
  isF2LSolved,
  isOLLSolved,
} from '../cube/cubeEngine';
import { invertAlgorithm, invertMoveStep, parseAlgorithm } from '../cube/notation';
import { CFOPCase, CubieState, MaskMode, MoveStep, StageKey } from '../cube/types';
import { CASES_BY_STAGE, F2L_CASES } from '../data';
import { soundEngine } from '../cube/soundEngine';
import {
  CfopSolveResult,
  CfopSolveStage,
  generateOfficialScramble,
  solveScrambleWithCFOP,
} from '../cube/cfopSolver';
import { CameraPreset, Cube3DHandle } from '../components/Cube3D';
import { AufMove } from '../components/TrainerPanel';
import { CfopPlaybackPhase } from '../components/CfopSolvePanel';

export type AppMode = 'catalog' | 'cfop-solve' | 'trainer' | 'free';

const MASTERED_STORAGE_KEY = 'cubo-cfop-mastered-v1';
const SOUND_STORAGE_KEY = 'cubo-cfop-sound-v1';
const AUF_CHOICES: AufMove[] = ['', 'U', "U'", 'U2'];

function loadSoundPreference(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

function invertAuf(auf: AufMove): AufMove {
  if (auf === 'U') return "U'";
  if (auf === "U'") return 'U';
  return auf;
}

function findPllPostAuf(stateAfterAlg: CubieState[]): string {
  if (isCubeSolved(stateAfterAlg)) return '';
  const centers = getCenterColors(stateAfterAlg);
  const yellowFace = Object.entries(centers).find(([, col]) => col === 'Y')?.[0] ?? 'U';
  for (const suffix of ['', "'", '2']) {
    const candidate = `${yellowFace}${suffix}`;
    if (isCubeSolved(applyAlgorithmString(stateAfterAlg, candidate))) {
      return candidate;
    }
  }
  return '';
}

function loadMastered(): Set<string> {
  try {
    const raw = localStorage.getItem(MASTERED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function useCubeController() {
  const [mode, setMode] = useState<AppMode>('catalog');
  const [activeStage, setActiveStage] = useState<StageKey>('F2L');
  const [selectedCase, setSelectedCase] = useState<CFOPCase>(F2L_CASES[0]);
  const [selectedAlgIndex, setSelectedAlgIndex] = useState(0);
  const [maskMode, setMaskMode] = useState<MaskMode>('pdf');
  const [cameraPresetState, setCameraPresetState] = useState<CameraPreset>('iso');
  const [speed, setSpeed] = useState(1.0);
  const [loopPlayback, setLoopPlayback] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadMastered());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const pref = loadSoundPreference();
    soundEngine.setEnabled(pref);
    return pref;
  });

  // Cube & Player state
  const [baseCubies, setBaseCubies] = useState<CubieState[]>(() =>
    applyAlgorithmString(createSolvedCube(), F2L_CASES[0].setup)
  );
  const [cubies, setCubies] = useState<CubieState[]>(() =>
    applyAlgorithmString(createSolvedCube(), F2L_CASES[0].setup)
  );
  const [steps, setSteps] = useState<MoveStep[]>(() =>
    parseAlgorithm(F2L_CASES[0].algorithms[0].notation)
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);
  const [activeStepLabel, setActiveStepLabel] = useState<string | null>(null);

  // Trainer AUF state
  const [randomAufEnabled, setRandomAufEnabled] = useState(false);
  const [trainerPreAuf, setTrainerPreAuf] = useState<AufMove>('');
  const [trainerPostAuf, setTrainerPostAuf] = useState('');

  // Official Scramble + CFOP Solve state
  const [cfopSolveResult, setCfopSolveResult] = useState<CfopSolveResult | null>(null);
  const [cfopPhase, setCfopPhase] = useState<CfopPlaybackPhase>('solve');

  // Free mode history & move flash
  const [freeHistory, setFreeHistory] = useState<string[]>([]);
  const [freeHistorySteps, setFreeHistorySteps] = useState<MoveStep[]>([]);
  const [lastMoveToken, setLastMoveToken] = useState<string | null>(null);

  const cubeRef = useRef<Cube3DHandle | null>(null);
  const playSessionRef = useRef(0);
  const manualMoveIdRef = useRef(0);
  const moveFlashTimerRef = useRef<number | null>(null);
  const speedRef = useRef(speed);
  const loopRef = useRef(loopPlayback);
  const cubiesRef = useRef(cubies);
  const baseCubiesRef = useRef(baseCubies);
  const stepsRef = useRef(steps);
  const stepIndexRef = useRef(stepIndex);
  const freeHistoryStepsRef = useRef(freeHistorySteps);

  speedRef.current = speed;
  loopRef.current = loopPlayback;
  cubiesRef.current = cubies;
  baseCubiesRef.current = baseCubies;
  stepsRef.current = steps;
  stepIndexRef.current = stepIndex;
  freeHistoryStepsRef.current = freeHistorySteps;

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled));
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(Array.from(masteredIds)));
    } catch {
      // ignore
    }
  }, [masteredIds]);

  const setCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPresetState(preset);
    cubeRef.current?.setCameraPreset(preset);
  }, []);

  const cycleCameraPreset = useCallback(() => {
    const order: CameraPreset[] = ['iso', 'top', 'back'];
    const next = order[(order.indexOf(cameraPresetState) + 1) % order.length];
    setCameraPreset(next);
  }, [cameraPresetState, setCameraPreset]);

  const stopPlayback = useCallback(() => {
    playSessionRef.current += 1;
    cubeRef.current?.cancelAnimation();
    setIsPlaying(false);
    setAnimatingIndex(null);
    setActiveStepLabel(null);
  }, []);

  const loadCaseIntoCube = useCallback(
    (cfopCase: CFOPCase, algIdx = 0, autoCamera = false, applyRandomAuf = false) => {
      stopPlayback();
      const safeAlgIdx = Math.min(algIdx, cfopCase.algorithms.length - 1);
      const baseSetupState = applyAlgorithmString(createSolvedCube(), cfopCase.setup);

      const setupAuf: AufMove = applyRandomAuf
        ? AUF_CHOICES[Math.floor(Math.random() * AUF_CHOICES.length)]
        : '';
      const preAuf = invertAuf(setupAuf);
      const displayedSetupState = setupAuf
        ? applyAlgorithmString(baseSetupState, setupAuf)
        : baseSetupState;

      const mainNotation = cfopCase.algorithms[safeAlgIdx].notation;
      const algWithPre = preAuf ? `${preAuf} ${mainNotation}` : mainNotation;
      let parsedSteps = parseAlgorithm(algWithPre);

      let postAuf = '';
      if (cfopCase.stage === 'PLL') {
        const afterMain = applyMoveSteps(displayedSetupState, parsedSteps);
        postAuf = findPllPostAuf(afterMain);
        if (postAuf && applyRandomAuf) {
          parsedSteps = parseAlgorithm(`${algWithPre} ${postAuf}`);
        }
      }

      setSelectedCase(cfopCase);
      setActiveStage(cfopCase.stage);
      setSelectedAlgIndex(safeAlgIdx);
      setTrainerPreAuf(preAuf);
      setTrainerPostAuf(postAuf);
      setBaseCubies(displayedSetupState);
      setCubies(displayedSetupState);
      setSteps(parsedSteps);
      setStepIndex(0);
      baseCubiesRef.current = displayedSetupState;
      cubiesRef.current = displayedSetupState;
      stepsRef.current = parsedSteps;
      stepIndexRef.current = 0;

      if (autoCamera) {
        setCameraPreset(cfopCase.stage === 'F2L' ? 'iso' : 'top');
      }
    },
    [stopPlayback, setCameraPreset]
  );

  const handleSelectStage = useCallback(
    (stage: StageKey) => {
      const firstCase = CASES_BY_STAGE[stage][0];
      loadCaseIntoCube(firstCase, 0, true);
    },
    [loadCaseIntoCube]
  );

  const handleSelectCase = useCallback(
    (cfopCase: CFOPCase) => {
      loadCaseIntoCube(cfopCase, 0, false);
    },
    [loadCaseIntoCube]
  );

  const handleStepCaseRelative = useCallback(
    (delta: -1 | 1) => {
      const list = CASES_BY_STAGE[selectedCase.stage];
      const currentIdx = list.findIndex((c) => c.id === selectedCase.id);
      if (currentIdx === -1) return;
      const nextIdx = (currentIdx + delta + list.length) % list.length;
      loadCaseIntoCube(list[nextIdx], 0, false);
    },
    [selectedCase, loadCaseIntoCube]
  );

  const handleSelectAlgIndex = useCallback(
    (idx: number) => {
      loadCaseIntoCube(selectedCase, idx, false);
    },
    [selectedCase, loadCaseIntoCube]
  );

  const loadCfopScramble = useCallback(
    (scrambleStr: string) => {
      stopPlayback();
      const result = solveScrambleWithCFOP(scrambleStr);
      setCfopSolveResult(result);
      setCfopPhase('solve');
      setBaseCubies(result.scrambledState);
      setCubies(result.scrambledState);
      setSteps(result.allSteps);
      setStepIndex(0);
      baseCubiesRef.current = result.scrambledState;
      cubiesRef.current = result.scrambledState;
      stepsRef.current = result.allSteps;
      stepIndexRef.current = 0;
      setCameraPreset('iso');
    },
    [stopPlayback, setCameraPreset]
  );

  const handleModeChange = useCallback(
    (nextMode: AppMode) => {
      stopPlayback();
      setMode(nextMode);
      if (nextMode === 'free') {
        const solved = createSolvedCube();
        setBaseCubies(solved);
        setCubies(solved);
        setSteps([]);
        setStepIndex(0);
        setFreeHistory([]);
        setFreeHistorySteps([]);
        setCameraPreset('iso');
      } else if (nextMode === 'cfop-solve') {
        if (cfopSolveResult) {
          setCfopPhase('solve');
          setBaseCubies(cfopSolveResult.scrambledState);
          setCubies(cfopSolveResult.scrambledState);
          setSteps(cfopSolveResult.allSteps);
          setStepIndex(0);
          baseCubiesRef.current = cfopSolveResult.scrambledState;
          cubiesRef.current = cfopSolveResult.scrambledState;
          stepsRef.current = cfopSolveResult.allSteps;
          stepIndexRef.current = 0;
          setCameraPreset('iso');
        } else {
          loadCfopScramble(generateOfficialScramble(20));
        }
      } else {
        loadCaseIntoCube(
          selectedCase,
          selectedAlgIndex,
          false,
          nextMode === 'trainer' ? randomAufEnabled : false
        );
      }
    },
    [
      stopPlayback,
      cfopSolveResult,
      loadCfopScramble,
      loadCaseIntoCube,
      selectedCase,
      selectedAlgIndex,
      randomAufEnabled,
      setCameraPreset,
    ]
  );

  const jumpToStep = useCallback(
    (targetIndex: number) => {
      stopPlayback();
      const clamped = Math.max(0, Math.min(targetIndex, stepsRef.current.length));
      const targetState = applyMoveSteps(baseCubiesRef.current, stepsRef.current.slice(0, clamped));
      setCubies(targetState);
      setStepIndex(clamped);
    },
    [stopPlayback]
  );

  const stepForwardOnce = useCallback(async () => {
    if (stepIndexRef.current >= stepsRef.current.length) return;
    stopPlayback();
    const idx = stepIndexRef.current;
    const step = stepsRef.current[idx];
    const nextState = applyMoveStep(cubiesRef.current, step);
    const duration = Math.round(320 / speedRef.current);

    setAnimatingIndex(idx);
    setActiveStepLabel(step.label);
    soundEngine.playMoveStep(step, duration);
    await cubeRef.current?.animateStep(step, nextState, duration);
    setCubies(nextState);
    setStepIndex(idx + 1);
    setAnimatingIndex(null);
    setActiveStepLabel(null);
    if (idx + 1 === stepsRef.current.length) {
      soundEngine.playSolvedChime();
    }
  }, [stopPlayback]);

  const stepBackwardOnce = useCallback(async () => {
    if (stepIndexRef.current <= 0) return;
    stopPlayback();
    const prevIdx = stepIndexRef.current - 1;
    const invStep = invertMoveStep(stepsRef.current[prevIdx]);
    const prevState = applyMoveSteps(baseCubiesRef.current, stepsRef.current.slice(0, prevIdx));
    const duration = Math.round(300 / speedRef.current);

    setAnimatingIndex(prevIdx);
    setActiveStepLabel(invStep.label);
    soundEngine.playMoveStep(invStep, duration);
    await cubeRef.current?.animateStep(invStep, prevState, duration);
    setCubies(prevState);
    setStepIndex(prevIdx);
    setAnimatingIndex(null);
    setActiveStepLabel(null);
  }, [stopPlayback]);

  const startPlayback = useCallback(
    async (fromBeginning = false, stopAtIndex?: number) => {
      const currentSteps = stepsRef.current;
      if (currentSteps.length === 0) return;

      stopPlayback();
      const sessionId = ++playSessionRef.current;
      setIsPlaying(true);

      const endLimit =
        stopAtIndex !== undefined ? Math.min(stopAtIndex, currentSteps.length) : currentSteps.length;

      let idx = fromBeginning || stepIndexRef.current >= endLimit ? 0 : stepIndexRef.current;
      let state =
        idx === 0
          ? baseCubiesRef.current
          : applyMoveSteps(baseCubiesRef.current, currentSteps.slice(0, idx));

      if (idx === 0) {
        setCubies(state);
        setStepIndex(0);
        await new Promise((r) => setTimeout(r, 140));
      }

      while (playSessionRef.current === sessionId) {
        if (idx >= endLimit) {
          if (loopRef.current && stopAtIndex === undefined) {
            await new Promise((r) => setTimeout(r, 550));
            if (playSessionRef.current !== sessionId) break;
            idx = 0;
            state = baseCubiesRef.current;
            setCubies(state);
            setStepIndex(0);
            await new Promise((r) => setTimeout(r, 250));
            if (playSessionRef.current !== sessionId) break;
          } else {
            break;
          }
        }

        const step = currentSteps[idx];
        const nextState = applyMoveStep(state, step);
        const duration = Math.round(340 / speedRef.current);

        setAnimatingIndex(idx);
        setActiveStepLabel(step.label);
        soundEngine.playMoveStep(step, duration);

        await cubeRef.current?.animateStep(step, nextState, duration);
        if (playSessionRef.current !== sessionId) break;

        state = nextState;
        idx += 1;
        setCubies(state);
        setStepIndex(idx);

        if (idx === currentSteps.length) {
          soundEngine.playSolvedChime();
        }

        const gap = Math.max(25, Math.round(70 / speedRef.current));
        await new Promise((r) => setTimeout(r, gap));
      }

      if (playSessionRef.current === sessionId) {
        setIsPlaying(false);
        setAnimatingIndex(null);
        setActiveStepLabel(null);
      }
    },
    [stopPlayback]
  );

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback(false);
    }
  }, [isPlaying, stopPlayback, startPlayback]);

  // CFOP Solve handlers
  const handleAnimateCfopScramble = useCallback(() => {
    if (!cfopSolveResult) return;
    stopPlayback();
    const solved = createSolvedCube();
    setCfopPhase('scramble');
    setBaseCubies(solved);
    setCubies(solved);
    setSteps(cfopSolveResult.scrambleSteps);
    setStepIndex(0);
    baseCubiesRef.current = solved;
    cubiesRef.current = solved;
    stepsRef.current = cfopSolveResult.scrambleSteps;
    stepIndexRef.current = 0;

    setTimeout(() => {
      startPlayback(true);
    }, 50);
  }, [cfopSolveResult, stopPlayback, startPlayback]);

  const handleGoToCfopScrambled = useCallback(() => {
    if (!cfopSolveResult) return;
    stopPlayback();
    setCfopPhase('solve');
    setBaseCubies(cfopSolveResult.scrambledState);
    setCubies(cfopSolveResult.scrambledState);
    setSteps(cfopSolveResult.allSteps);
    setStepIndex(0);
    baseCubiesRef.current = cfopSolveResult.scrambledState;
    cubiesRef.current = cfopSolveResult.scrambledState;
    stepsRef.current = cfopSolveResult.allSteps;
    stepIndexRef.current = 0;
  }, [cfopSolveResult, stopPlayback]);

  const handleJumpToCfopStep = useCallback(
    (targetIdx: number) => {
      if (!cfopSolveResult) return;
      stopPlayback();
      setCfopPhase('solve');
      const clamped = Math.max(0, Math.min(targetIdx, cfopSolveResult.allSteps.length));
      const targetState = applyMoveSteps(
        cfopSolveResult.scrambledState,
        cfopSolveResult.allSteps.slice(0, clamped)
      );
      setBaseCubies(cfopSolveResult.scrambledState);
      setCubies(targetState);
      setSteps(cfopSolveResult.allSteps);
      setStepIndex(clamped);
      baseCubiesRef.current = cfopSolveResult.scrambledState;
      cubiesRef.current = targetState;
      stepsRef.current = cfopSolveResult.allSteps;
      stepIndexRef.current = clamped;
    },
    [cfopSolveResult, stopPlayback]
  );

  const handleTogglePlayCfopSolve = useCallback(() => {
    if (!cfopSolveResult) return;
    if (isPlaying && cfopPhase === 'solve') {
      stopPlayback();
      return;
    }
    if (cfopPhase !== 'solve') {
      handleGoToCfopScrambled();
      setTimeout(() => startPlayback(true), 50);
    } else {
      startPlayback(false);
    }
  }, [cfopSolveResult, isPlaying, cfopPhase, stopPlayback, handleGoToCfopScrambled, startPlayback]);

  const handlePlayCfopStage = useCallback(
    (stage: CfopSolveStage) => {
      if (!cfopSolveResult || stage.steps.length === 0) return;
      handleJumpToCfopStep(stage.startStepIndex);
      setTimeout(() => {
        startPlayback(false, stage.endStepIndex);
      }, 50);
    },
    [cfopSolveResult, handleJumpToCfopStep, startPlayback]
  );

  // Free mode handlers
  const flashMoveFeedback = useCallback((label: string) => {
    setLastMoveToken(label);
    if (moveFlashTimerRef.current !== null) {
      window.clearTimeout(moveFlashTimerRef.current);
    }
    moveFlashTimerRef.current = window.setTimeout(() => {
      setLastMoveToken(null);
      moveFlashTimerRef.current = null;
    }, 180);
  }, []);

  const handleManualMove = useCallback(
    (token: string) => {
      const parsed = parseAlgorithm(token);
      if (parsed.length === 0) return;
      const step = parsed[0];

      playSessionRef.current += 1;
      setIsPlaying(false);
      setAnimatingIndex(null);

      const prevState = cubiesRef.current;
      const nextState = applyMoveStep(prevState, step);
      cubiesRef.current = nextState;
      baseCubiesRef.current = nextState;
      freeHistoryStepsRef.current = [...freeHistoryStepsRef.current, step];

      const moveId = ++manualMoveIdRef.current;
      const duration = Math.max(60, Math.round(130 / speedRef.current));

      soundEngine.playMoveStep(step, duration);
      cubeRef.current?.animateStepFrom(prevState, step, nextState, duration).then(() => {
        if (manualMoveIdRef.current === moveId) {
          setActiveStepLabel(null);
        }
      });

      if (!isCubeSolved(prevState) && isCubeSolved(nextState)) {
        soundEngine.playSolvedChime();
      }

      setActiveStepLabel(step.label);
      flashMoveFeedback(step.label);
      setCubies(nextState);
      setBaseCubies(nextState);
      setSteps([]);
      setStepIndex(0);
      setFreeHistory((prev) => [...prev, step.label]);
      setFreeHistorySteps(freeHistoryStepsRef.current);
    },
    [flashMoveFeedback]
  );

  const handleUndoFreeMove = useCallback(() => {
    const histSteps = freeHistoryStepsRef.current;
    if (histSteps.length === 0) return;

    playSessionRef.current += 1;
    setIsPlaying(false);
    setAnimatingIndex(null);

    const lastStep = histSteps[histSteps.length - 1];
    const invStep = invertMoveStep(lastStep);
    const prevState = cubiesRef.current;
    const nextState = applyMoveStep(prevState, invStep);
    const nextHistSteps = histSteps.slice(0, -1);

    cubiesRef.current = nextState;
    baseCubiesRef.current = nextState;
    freeHistoryStepsRef.current = nextHistSteps;

    const moveId = ++manualMoveIdRef.current;
    const duration = Math.max(60, Math.round(120 / speedRef.current));

    soundEngine.playMoveStep(invStep, duration);
    cubeRef.current?.animateStepFrom(prevState, invStep, nextState, duration).then(() => {
      if (manualMoveIdRef.current === moveId) {
        setActiveStepLabel(null);
      }
    });

    setActiveStepLabel(invStep.label);
    flashMoveFeedback(invStep.label);
    setCubies(nextState);
    setBaseCubies(nextState);
    setFreeHistory((prev) => prev.slice(0, -1));
    setFreeHistorySteps(nextHistSteps);
  }, [flashMoveFeedback]);

  const handleResetFreeCube = useCallback(() => {
    stopPlayback();
    manualMoveIdRef.current += 1;
    const solved = createSolvedCube();
    cubiesRef.current = solved;
    baseCubiesRef.current = solved;
    freeHistoryStepsRef.current = [];
    setBaseCubies(solved);
    setCubies(solved);
    setSteps([]);
    setStepIndex(0);
    setFreeHistory([]);
    setFreeHistorySteps([]);
  }, [stopPlayback]);

  const handleScrambleFreeCube = useCallback(
    (scramble: string) => {
      stopPlayback();
      manualMoveIdRef.current += 1;
      const parsed = parseAlgorithm(scramble);
      const scrambled = applyMoveSteps(createSolvedCube(), parsed);
      cubiesRef.current = scrambled;
      baseCubiesRef.current = scrambled;
      freeHistoryStepsRef.current = parsed;
      setBaseCubies(scrambled);
      setCubies(scrambled);
      setSteps([]);
      setStepIndex(0);
      setFreeHistory(parsed.map((s) => s.label));
      setFreeHistorySteps(parsed);
    },
    [stopPlayback]
  );

  const handleLoadCustomAlgorithm = useCallback(
    (notation: string, applyInverseSetup: boolean) => {
      stopPlayback();
      const parsed = parseAlgorithm(notation);
      if (parsed.length === 0) return;
      const startState = applyInverseSetup
        ? applyMoveSteps(createSolvedCube(), invertAlgorithm(parsed))
        : cubiesRef.current;

      setBaseCubies(startState);
      setCubies(startState);
      setSteps(parsed);
      setStepIndex(0);

      baseCubiesRef.current = startState;
      cubiesRef.current = startState;
      stepsRef.current = parsed;
      stepIndexRef.current = 0;

      setTimeout(() => {
        startPlayback(true);
      }, 60);
    },
    [stopPlayback, startPlayback]
  );

  const toggleMastered = useCallback((caseId: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(caseId)) next.delete(caseId);
      else next.add(caseId);
      return next;
    });
  }, []);

  const cycleSpeed = useCallback(() => {
    const presets = [0.5, 1.0, 1.5, 2.0];
    const currentIdx = presets.findIndex((p) => Math.abs(p - speed) < 0.05);
    const next = presets[(currentIdx + 1) % presets.length];
    setSpeed(next);
  }, [speed]);

  const stageSolvedStatus = useMemo(() => {
    if (mode === 'free') {
      return isCubeSolved(cubies) ? 'Resolvido' : null;
    }
    if (mode === 'cfop-solve') {
      if (cfopPhase === 'scramble') {
        return stepIndex === steps.length ? 'Scramble aplicado' : 'Embaralhando…';
      }
      if (isCubeSolved(cubies)) return 'Cubo resolvido!';
      if (isOLLSolved(cubies)) return 'OLL feito → PLL';
      if (isF2LSolved(cubies)) return 'F2L feito → OLL';
      return null;
    }
    if (selectedCase.stage === 'F2L') {
      return isF2LSolved(cubies) ? 'F2L resolvido!' : null;
    }
    if (selectedCase.stage === 'OLL') {
      return isOLLSolved(cubies) ? 'OLL resolvido!' : null;
    }
    return isCubeSolvedUpToAUF(cubies) ? 'PLL resolvido!' : null;
  }, [cubies, mode, selectedCase.stage, cfopPhase, stepIndex, steps.length]);

  const currentAlg = selectedCase.algorithms[selectedAlgIndex] ?? selectedCase.algorithms[0];
  const cubeStageForMask: StageKey | 'FREE' =
    mode === 'free' || mode === 'cfop-solve' ? 'FREE' : selectedCase.stage;
  const cubeIsSolved = useMemo(() => isCubeSolved(cubies), [cubies]);

  return {
    // refs
    cubeRef,
    // state
    mode,
    activeStage,
    selectedCase,
    selectedAlgIndex,
    currentAlg,
    maskMode,
    cameraPreset: cameraPresetState,
    speed,
    loopPlayback,
    masteredIds,
    soundEnabled,
    cubies,
    steps,
    stepIndex,
    isPlaying,
    animatingIndex,
    activeStepLabel,
    randomAufEnabled,
    trainerPreAuf,
    trainerPostAuf,
    cfopSolveResult,
    cfopPhase,
    freeHistory,
    lastMoveToken,
    stageSolvedStatus,
    cubeStageForMask,
    cubeIsSolved,
    // setters / handlers
    setMaskMode,
    setSpeed,
    cycleSpeed,
    setLoopPlayback,
    setSoundEnabled,
    setRandomAufEnabled,
    setCameraPreset,
    cycleCameraPreset,
    handleModeChange,
    handleSelectStage,
    handleSelectCase,
    handleStepCaseRelative,
    handleSelectAlgIndex,
    loadCaseIntoCube,
    jumpToStep,
    stepForwardOnce,
    stepBackwardOnce,
    startPlayback,
    stopPlayback,
    togglePlayPause,
    toggleMastered,
    loadCfopScramble,
    handleGenerateNewCfopScramble: () => loadCfopScramble(generateOfficialScramble(20)),
    handleAnimateCfopScramble,
    handleGoToCfopScrambled,
    handleJumpToCfopStep,
    handleTogglePlayCfopSolve,
    handlePlayCfopStage,
    handleManualMove,
    handleUndoFreeMove,
    handleResetFreeCube,
    handleScrambleFreeCube,
    handleLoadCustomAlgorithm,
  };
}

export type CubeController = ReturnType<typeof useCubeController>;
