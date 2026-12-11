import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Box,
  CheckCircle2,
  Copy,
  Eye,
  GraduationCap,
  Layers,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  StepBack,
  StepForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
} from './cube/cubeEngine';
import { invertAlgorithm, invertMoveStep, parseAlgorithm } from './cube/notation';
import { CFOPCase, CubieState, MaskMode, MoveStep, StageKey } from './cube/types';
import { CASES_BY_STAGE, F2L_CASES } from './data';
import { soundEngine } from './cube/soundEngine';
import {
  CfopSolveResult,
  CfopSolveStage,
  generateOfficialScramble,
  solveScrambleWithCFOP,
} from './cube/cfopSolver';
import { CameraPreset, Cube3D, Cube3DHandle } from './components/Cube3D';
import { CatalogSidebar } from './components/CatalogSidebar';
import { NotationStrip } from './components/NotationStrip';
import { AufMove, TrainerPanel } from './components/TrainerPanel';
import { FreeModePanel, KeyboardLayout } from './components/FreeModePanel';
import { CfopPlaybackPhase, CfopSolvePanel } from './components/CfopSolvePanel';

type AppMode = 'catalog' | 'cfop-solve' | 'trainer' | 'free';

const MASTERED_STORAGE_KEY = 'cubo-cfop-mastered-v1';
const SOUND_STORAGE_KEY = 'cubo-cfop-sound-v1';

function loadSoundPreference(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

const AUF_CHOICES: AufMove[] = ['', 'U', "U'", 'U2'];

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

export function App() {
  const [mode, setMode] = useState<AppMode>('catalog');
  const [activeStage, setActiveStage] = useState<StageKey>('F2L');
  const [selectedCase, setSelectedCase] = useState<CFOPCase>(F2L_CASES[0]);
  const [selectedAlgIndex, setSelectedAlgIndex] = useState(0);
  const [maskMode, setMaskMode] = useState<MaskMode>('pdf');
  const [speed, setSpeed] = useState(1.0); // 0.25x .. 3.0x
  const [loopPlayback, setLoopPlayback] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadMastered());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const pref = loadSoundPreference();
    soundEngine.setEnabled(pref);
    return pref;
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  // Free mode history & real-time keyboard state
  const [freeHistory, setFreeHistory] = useState<string[]>([]);
  const [freeHistorySteps, setFreeHistorySteps] = useState<MoveStep[]>([]);
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayout>('notation');
  const [lastKeyMove, setLastKeyMove] = useState<string | null>(null);
  const [keyboardPaused, setKeyboardPaused] = useState(false);

  const cubeRef = useRef<Cube3DHandle | null>(null);
  const playSessionRef = useRef(0);
  const manualMoveIdRef = useRef(0);
  const keyFlashTimerRef = useRef<number | null>(null);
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
      // ignore storage quota errors
    }
  }, [masteredIds]);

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
        cubeRef.current?.setCameraPreset(cfopCase.stage === 'F2L' ? 'iso' : 'top');
      }
    },
    [stopPlayback]
  );

  const handleSelectStage = (stage: StageKey) => {
    const firstCase = CASES_BY_STAGE[stage][0];
    loadCaseIntoCube(firstCase, 0, true);
  };

  const handleSelectCase = (cfopCase: CFOPCase) => {
    loadCaseIntoCube(cfopCase, 0, false);
  };

  const handleSelectAlgIndex = (idx: number) => {
    loadCaseIntoCube(selectedCase, idx, false);
  };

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
      cubeRef.current?.setCameraPreset('iso');
    },
    [stopPlayback]
  );

  const handleModeChange = (nextMode: AppMode) => {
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
      cubeRef.current?.setCameraPreset('iso');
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
        cubeRef.current?.setCameraPreset('iso');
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
  };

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
        // Tiny pause so user sees the setup state cleanly before the first move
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

        // Brief pause between moves for visual clarity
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

  // CFOP Solve mode handlers
  const handleAnimateCfopScramble = () => {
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
  };

  const handleGoToCfopScrambled = () => {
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
  };

  const handleJumpToCfopStep = (targetIdx: number) => {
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
  };

  const handleTogglePlayCfopSolve = () => {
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
  };

  const handlePlayCfopStage = (stage: CfopSolveStage) => {
    if (!cfopSolveResult || stage.steps.length === 0) return;
    handleJumpToCfopStep(stage.startStepIndex);
    setTimeout(() => {
      startPlayback(false, stage.endStepIndex);
    }, 50);
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback(false);
    }
  };

  // Free mode real-time handlers (zero-latency interruptible animation — never drops keypresses)
  const flashKeyFeedback = useCallback((label: string) => {
    setLastKeyMove(label);
    if (keyFlashTimerRef.current !== null) {
      window.clearTimeout(keyFlashTimerRef.current);
    }
    keyFlashTimerRef.current = window.setTimeout(() => {
      setLastKeyMove(null);
      keyFlashTimerRef.current = null;
    }, 180);
  }, []);

  const handleManualMove = useCallback(
    (token: string) => {
      const parsed = parseAlgorithm(token);
      if (parsed.length === 0) return;
      const step = parsed[0];

      // Stop any active algorithmic playback session
      playSessionRef.current += 1;
      setIsPlaying(false);
      setAnimatingIndex(null);

      // Compute next state synchronously from authoritative ref so rapid keypresses
      // always chain in exact order with 0 dropped inputs
      const prevState = cubiesRef.current;
      const nextState = applyMoveStep(prevState, step);
      cubiesRef.current = nextState;
      baseCubiesRef.current = nextState;
      freeHistoryStepsRef.current = [...freeHistoryStepsRef.current, step];

      const moveId = ++manualMoveIdRef.current;
      const duration = Math.max(60, Math.round(130 / speedRef.current));

      // Trigger Three.js animation & speedcube click sound immediately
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
      flashKeyFeedback(step.label);
      setCubies(nextState);
      setBaseCubies(nextState);
      setSteps([]);
      setStepIndex(0);
      setFreeHistory((prev) => [...prev, step.label]);
      setFreeHistorySteps(freeHistoryStepsRef.current);
    },
    [flashKeyFeedback]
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
    flashKeyFeedback(invStep.label);
    setCubies(nextState);
    setBaseCubies(nextState);
    setFreeHistory((prev) => prev.slice(0, -1));
    setFreeHistorySteps(nextHistSteps);
  }, [flashKeyFeedback]);

  const handleResetFreeCube = () => {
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
  };

  const handleScrambleFreeCube = (scramble: string) => {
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
  };

  const handleLoadCustomAlgorithm = (notation: string, applyInverseSetup: boolean) => {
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

    // Update refs immediately before triggering playback
    baseCubiesRef.current = startState;
    cubiesRef.current = startState;
    stepsRef.current = parsed;
    stepIndexRef.current = 0;

    setTimeout(() => {
      startPlayback(true);
    }, 60);
  };

  // Track whether focus is inside a text field so UI displays "Ao Vivo" vs "Pausado (texto)"
  useEffect(() => {
    if (mode !== 'free') {
      setKeyboardPaused(false);
      return;
    }
    const isTextElement = (el: Element | null) =>
      !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');

    const updateFocusState = () => setKeyboardPaused(isTextElement(document.activeElement));
    updateFocusState();
    window.addEventListener('focusin', updateFocusState);
    window.addEventListener('focusout', updateFocusState);
    return () => {
      window.removeEventListener('focusin', updateFocusState);
      window.removeEventListener('focusout', updateFocusState);
    };
  }, [mode]);

  // Real-time keyboard input in Free mode (supports Direct Notation + csTimer Speedcube layout)
  useEffect(() => {
    if (mode !== 'free') return;

    const directMap: Record<string, string> = {
      KeyR: 'R',
      KeyL: 'L',
      KeyU: 'U',
      KeyD: 'D',
      KeyF: 'F',
      KeyB: 'B',
      KeyM: 'M',
      KeyE: 'E',
      KeyS: 'S',
      KeyX: 'x',
      KeyY: 'y',
      KeyZ: 'z',
    };

    const speedcubeMap: Record<string, string> = {
      KeyI: 'R',
      KeyK: "R'",
      KeyJ: 'U',
      KeyF: "U'",
      KeyH: 'F',
      KeyG: "F'",
      KeyD: 'L',
      KeyE: "L'",
      KeyS: 'D',
      KeyL: "D'",
      KeyW: 'B',
      KeyO: "B'",
      KeyU: 'Rw',
      KeyM: "Rw'",
      KeyV: 'Lw',
      KeyR: "Lw'",
      Digit5: "M'",
      Digit6: "M'",
      Period: 'M',
      Semicolon: 'y',
      KeyA: "y'",
      KeyT: 'x',
      KeyY: 'x',
      KeyN: "x'",
      KeyB: "x'",
      KeyP: 'z',
      KeyQ: "z'",
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;

      if (e.code === 'Backspace') {
        e.preventDefault();
        handleUndoFreeMove();
        return;
      }

      if (keyboardLayout === 'speedcube') {
        const move = speedcubeMap[e.code];
        if (move) {
          e.preventDefault();
          handleManualMove(move);
        }
        return;
      }

      const base = directMap[e.code];
      if (base) {
        e.preventDefault();
        const tok = e.shiftKey ? `${base}'` : base;
        handleManualMove(tok);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, keyboardLayout, handleManualMove, handleUndoFreeMove]);

  const toggleMastered = (caseId: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(caseId)) next.delete(caseId);
      else next.add(caseId);
      return next;
    });
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1300);
  };

  const setCameraPreset = (preset: CameraPreset) => {
    cubeRef.current?.setCameraPreset(preset);
  };

  // Stage completion indicator badge
  const stageSolvedStatus = useMemo(() => {
    if (mode === 'free') {
      return isCubeSolved(cubies) ? 'Cubo 100% resolvido' : null;
    }
    if (mode === 'cfop-solve') {
      if (cfopPhase === 'scramble') {
        return stepIndex === steps.length ? 'Scramble aplicado!' : 'Aplicando Scramble...';
      }
      if (isCubeSolved(cubies)) return 'Cubo resolvido (CFOP)!';
      if (isOLLSolved(cubies)) return 'OLL concluído → PLL';
      if (isF2LSolved(cubies)) return 'F2L concluído → OLL';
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

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand">
          <div className="brand-logo">
            <Box size={20} />
          </div>
          <div>
            <h1 className="brand-title">CFOP 3D Studio</h1>
            <span className="brand-sub">119 casos validados • F2L, OLL & PLL</span>
          </div>
        </div>

        <nav className="mode-switcher" aria-label="Modos do aplicativo">
          <button
            type="button"
            className={`mode-btn ${mode === 'catalog' ? 'active' : ''}`}
            onClick={() => handleModeChange('catalog')}
          >
            <BookOpen size={16} />
            <span>Catálogo (119)</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'cfop-solve' ? 'active' : ''}`}
            onClick={() => handleModeChange('cfop-solve')}
          >
            <Sparkles size={16} />
            <span>Solve CFOP</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'trainer' ? 'active' : ''}`}
            onClick={() => handleModeChange('trainer')}
          >
            <GraduationCap size={16} />
            <span>Treino Flashcards</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'free' ? 'active' : ''}`}
            onClick={() => handleModeChange('free')}
          >
            <Sliders size={16} />
            <span>Cubo Livre & Notação</span>
          </button>
        </nav>

        <div className="top-nav-right">
          <button
            type="button"
            className={`sound-toggle-btn ${soundEnabled ? 'active' : ''}`}
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'Silenciar sons do cubo' : 'Ativar sons de clique do speedcube'}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>{soundEnabled ? 'Som On' : 'Mudo'}</span>
          </button>
          <div className="mastery-summary" title="Casos dominados no total">
            <CheckCircle2 size={15} />
            <span>{masteredIds.size} / 119 dominados</span>
          </div>
        </div>
      </header>

      <main className={`workspace-grid mode-${mode}`}>
        {mode === 'catalog' && (
          <CatalogSidebar
            activeStage={activeStage}
            selectedCaseId={selectedCase.id}
            masteredIds={masteredIds}
            onSelectStage={handleSelectStage}
            onSelectCase={handleSelectCase}
          />
        )}

        <section className="stage-column">
          <div className="cube-card">
            <div className="cube-toolbar">
              <div className="toolbar-group">
                <button
                  type="button"
                  className="tool-chip"
                  onClick={() => setCameraPreset('iso')}
                  title="Vista isométrica padrão (F2L / 3D)"
                >
                  Iso 3D
                </button>
                <button
                  type="button"
                  className="tool-chip"
                  onClick={() => setCameraPreset('top')}
                  title="Vista superior inclinada (ideal para OLL e PLL)"
                >
                  Vista Topo
                </button>
                <button
                  type="button"
                  className="tool-chip"
                  onClick={() => setCameraPreset('back')}
                  title="Vista traseira"
                >
                  Traseira
                </button>
              </div>

              {mode !== 'free' && mode !== 'cfop-solve' && (
                <div className="toolbar-group">
                  <button
                    type="button"
                    className={`tool-chip ${maskMode === 'pdf' ? 'active' : ''}`}
                    onClick={() => setMaskMode(maskMode === 'pdf' ? 'full' : 'pdf')}
                    title="Alterna entre máscara de cores estilo PDF (peças irrelevantes em cinza) e cubo colorido completo"
                  >
                    {maskMode === 'pdf' ? <Layers size={14} /> : <Eye size={14} />}
                    <span>{maskMode === 'pdf' ? 'Máscara PDF' : 'Cubo Completo'}</span>
                  </button>
                </div>
              )}

              {stageSolvedStatus && (
                <div className="solved-banner">
                  <CheckCircle2 size={14} />
                  <span>{stageSolvedStatus}</span>
                </div>
              )}
            </div>

            <Cube3D
              ref={cubeRef}
              cubies={cubies}
              stage={cubeStageForMask}
              maskMode={maskMode}
              activeStepLabel={activeStepLabel}
            />

            {/* Step-by-step Playback Controls */}
            {steps.length > 0 && (
              <div className="player-bar">
                <div className="player-buttons">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => jumpToStep(0)}
                    title="Voltar para o Setup inicial"
                  >
                    <SkipBack size={17} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={stepBackwardOnce}
                    disabled={stepIndex <= 0 || isPlaying}
                    title="Voltar 1 movimento"
                  >
                    <StepBack size={17} />
                  </button>
                  <button
                    type="button"
                    className="play-main-btn"
                    onClick={togglePlayPause}
                    title={isPlaying ? 'Pausar' : 'Reproduzir algoritmo'}
                  >
                    {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={stepForwardOnce}
                    disabled={stepIndex >= steps.length || isPlaying}
                    title="Avançar 1 movimento"
                  >
                    <StepForward size={17} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => jumpToStep(steps.length)}
                    title="Ir para o estado resolvido"
                  >
                    <SkipForward size={17} />
                  </button>
                  <button
                    type="button"
                    className={`icon-btn ${loopPlayback ? 'active' : ''}`}
                    onClick={() => setLoopPlayback((v) => !v)}
                    title="Repetir em loop"
                  >
                    <Repeat size={16} />
                  </button>
                </div>

                <div className="player-progress-info">
                  <span className="mono step-counter">
                    {stepIndex} / {steps.length}
                  </span>
                  <div className="speed-control">
                    <span className="speed-label">Vel: {speed.toFixed(2)}×</span>
                    <input
                      id="playback-speed"
                      name="playbackSpeed"
                      type="range"
                      min={0.25}
                      max={3}
                      step={0.25}
                      value={speed}
                      onChange={(e) => setSpeed(parseFloat(e.target.value))}
                      aria-label="Velocidade da animação"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {steps.length > 0 && mode !== 'trainer' && (
            <div className="notation-card">
              <div className="notation-card-header">
                <span className="section-label">
                  {mode === 'cfop-solve'
                    ? cfopPhase === 'scramble'
                      ? 'Animando Setup (Scramble Oficial WCA)'
                      : 'Solve CFOP completa (clique em qualquer lance para pular)'
                    : 'Sequência passo a passo (clique em qualquer movimento para pular)'}
                </span>
                <button
                  type="button"
                  className="btn-ghost small"
                  onClick={() =>
                    copyText(
                      'active-alg',
                      mode === 'catalog' ? currentAlg.notation : steps.map((s) => s.label).join(' ')
                    )
                  }
                >
                  <Copy size={13} />
                  {copiedKey === 'active-alg' ? 'Copiado!' : 'Copiar Alg'}
                </button>
              </div>
              <NotationStrip
                steps={steps}
                currentStepIndex={stepIndex}
                animatingIndex={animatingIndex}
                onJumpToStep={jumpToStep}
              />
            </div>
          )}
        </section>

        {/* Right inspector panel */}
        <section className="detail-column">
          {mode === 'catalog' && (
            <div className="case-detail-panel">
              <div className="panel-section">
                <div className="detail-header-row">
                  <div>
                    <span className={`stage-badge stage-${selectedCase.stage.toLowerCase()}`}>
                      {selectedCase.stage}
                    </span>
                    <h2 className="detail-title">
                      {selectedCase.code} — {selectedCase.name}
                    </h2>
                    <p className="detail-category">{selectedCase.category}</p>
                  </div>
                  <button
                    type="button"
                    className={`mastery-toggle-btn ${masteredIds.has(selectedCase.id) ? 'mastered' : ''}`}
                    onClick={() => toggleMastered(selectedCase.id)}
                  >
                    <CheckCircle2 size={16} />
                    <span>{masteredIds.has(selectedCase.id) ? 'Dominado' : 'Marcar Dominado'}</span>
                  </button>
                </div>
              </div>

              <div className="panel-section">
                <div className="panel-title-row">
                  <h3>Algoritmos ({selectedCase.algorithms.length})</h3>
                  <span className="muted-text">Clique para carregar no 3D</span>
                </div>

                <div className="alg-list">
                  {selectedCase.algorithms.map((alg, idx) => {
                    const active = idx === selectedAlgIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`alg-option ${active ? 'active' : ''}`}
                        onClick={() => handleSelectAlgIndex(idx)}
                      >
                        <div className="alg-option-top">
                          <span className={`alg-badge ${alg.isMain ? 'main' : ''}`}>
                            {alg.isMain ? 'Algoritmo Principal' : `Alternativo ${idx}`}
                          </span>
                          {alg.affectsOtherSlots && (
                            <span className="warn-badge" title="Observação do PDF F2L PRO">
                              <AlertTriangle size={12} /> Afeta outros slots
                            </span>
                          )}
                        </div>
                        <code className="alg-notation-code mono">{alg.notation}</code>
                        {alg.note && <span className="alg-note">{alg.note}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="panel-section">
                <div className="panel-title-row">
                  <h3>Setup (Como montar o caso)</h3>
                  <div className="setup-actions">
                    <button
                      type="button"
                      className="btn-ghost small"
                      onClick={() => copyText('setup', selectedCase.setup)}
                    >
                      <Copy size={13} />
                      {copiedKey === 'setup' ? 'Copiado!' : 'Copiar'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary small"
                      onClick={() => jumpToStep(0)}
                    >
                      <RotateCcw size={13} />
                      Aplicar Setup
                    </button>
                  </div>
                </div>
                <div className="setup-box mono">{selectedCase.setup}</div>
              </div>

              <div className="panel-section legend-section">
                <h3>Notações Especiais dos PDFs</h3>
                <ul className="legend-list">
                  <li>
                    <code>( ... )</code> — Triggers / blocos agrupados (ex.: <code>(R U R&apos; U&apos;)3</code>)
                  </li>
                  <li>
                    <code>U2&apos; / R2&apos; / M2&apos;</code> — Giro duplo de 180° no sentido anti-horário
                  </li>
                  <li>
                    <code>{'{U D\'} / {D U\'}'}</code> — Giro simultâneo de duas camadas (PLLs G)
                  </li>
                  <li>
                    <code>Rw, Fw, Lw, Uw, Dw</code> — Camadas duplas (wide); <code>M, S, E</code> — Meios;{' '}
                    <code>x, y, z</code> — Rotações
                  </li>
                </ul>
              </div>
            </div>
          )}

          {mode === 'cfop-solve' && cfopSolveResult && (
            <CfopSolvePanel
              solveResult={cfopSolveResult}
              playbackPhase={cfopPhase}
              currentStepIndex={stepIndex}
              isPlaying={isPlaying}
              onGenerateNewScramble={() => loadCfopScramble(generateOfficialScramble(20))}
              onApplyCustomScramble={loadCfopScramble}
              onAnimateScrambleSetup={handleAnimateCfopScramble}
              onGoToScrambledState={handleGoToCfopScrambled}
              onTogglePlaySolve={handleTogglePlayCfopSolve}
              onJumpToSolveStep={handleJumpToCfopStep}
              onPlayStage={handlePlayCfopStage}
            />
          )}

          {mode === 'trainer' && (
            <TrainerPanel
              currentCase={selectedCase}
              masteredIds={masteredIds}
              randomAufEnabled={randomAufEnabled}
              preAuf={trainerPreAuf}
              postAuf={trainerPostAuf}
              onToggleRandomAuf={(enabled) => {
                setRandomAufEnabled(enabled);
                loadCaseIntoCube(selectedCase, 0, false, enabled);
              }}
              onLoadCase={(c, useRandomAuf) =>
                loadCaseIntoCube(c, 0, false, useRandomAuf ?? randomAufEnabled)
              }
              onPlaySolution={() => startPlayback(true)}
              onToggleMastered={toggleMastered}
              isPlaying={isPlaying}
            />
          )}

          {mode === 'free' && (
            <FreeModePanel
              history={freeHistory}
              isSolved={isCubeSolved(cubies)}
              keyboardLayout={keyboardLayout}
              lastKeyMove={lastKeyMove}
              keyboardPaused={keyboardPaused}
              onChangeKeyboardLayout={setKeyboardLayout}
              onManualMove={handleManualMove}
              onUndoMove={handleUndoFreeMove}
              onResetCube={handleResetFreeCube}
              onScramble={handleScrambleFreeCube}
              onLoadCustomAlgorithm={handleLoadCustomAlgorithm}
            />
          )}
        </section>
      </main>
    </div>
  );
}

export default App;

