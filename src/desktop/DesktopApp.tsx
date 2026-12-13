import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Box,
  CheckCircle2,
  Copy,
  Eye,
  GraduationCap,
  HelpCircle,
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
  X,
} from 'lucide-react';
import { Cube3D } from '../components/Cube3D';
import { CatalogSidebar } from '../components/CatalogSidebar';
import { NotationStrip } from '../components/NotationStrip';
import { TrainerPanel } from '../components/TrainerPanel';
import { FreeModePanel, KeyboardLayout } from '../components/FreeModePanel';
import { CfopSolvePanel } from '../components/CfopSolvePanel';
import { CubeController } from '../hooks/useCubeController';

interface DesktopAppProps {
  ctrl: CubeController;
}

const SPEED_PRESETS = [0.5, 1.0, 1.5, 2.0];

export const DesktopApp: React.FC<DesktopAppProps> = ({ ctrl }) => {
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayout>('notation');
  const [keyboardPaused, setKeyboardPaused] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showNotationModal, setShowNotationModal] = useState(false);

  const { mode, handleManualMove, handleUndoFreeMove } = ctrl;

  // Track whether focus is inside a text field (PC keyboard only)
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

  // PC-only real-time keyboard controls in Free mode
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
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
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

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1300);
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand">
          <div className="brand-logo">
            <Box size={18} />
          </div>
          <h1 className="brand-title">CFOP 3D</h1>
        </div>

        <nav className="mode-switcher" aria-label="Modos do aplicativo">
          <button
            type="button"
            className={`mode-btn ${ctrl.mode === 'catalog' ? 'active' : ''}`}
            onClick={() => ctrl.handleModeChange('catalog')}
          >
            <BookOpen size={15} />
            <span>Catálogo</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${ctrl.mode === 'cfop-solve' ? 'active' : ''}`}
            onClick={() => ctrl.handleModeChange('cfop-solve')}
          >
            <Sparkles size={15} />
            <span>Solve</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${ctrl.mode === 'trainer' ? 'active' : ''}`}
            onClick={() => ctrl.handleModeChange('trainer')}
          >
            <GraduationCap size={15} />
            <span>Treino</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${ctrl.mode === 'free' ? 'active' : ''}`}
            onClick={() => ctrl.handleModeChange('free')}
          >
            <Sliders size={15} />
            <span>Livre</span>
          </button>
        </nav>

        <div className="top-nav-right">
          <div className="mastery-summary" title="Casos CFOP dominados">
            <CheckCircle2 size={14} />
            <span>{ctrl.masteredIds.size}/119</span>
          </div>

          <button
            type="button"
            className="nav-icon-btn"
            onClick={() => setShowNotationModal(true)}
            title="Guia de notação"
            aria-label="Guia de notação"
          >
            <HelpCircle size={16} />
          </button>

          <button
            type="button"
            className={`nav-icon-btn ${ctrl.soundEnabled ? 'active' : ''}`}
            onClick={() => ctrl.setSoundEnabled((v) => !v)}
            title={ctrl.soundEnabled ? 'Silenciar som' : 'Ativar som do cubo'}
            aria-label={ctrl.soundEnabled ? 'Silenciar som' : 'Ativar som'}
          >
            {ctrl.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </header>

      <main className={`workspace-grid mode-${ctrl.mode}`}>
        {ctrl.mode === 'catalog' && (
          <CatalogSidebar
            activeStage={ctrl.activeStage}
            selectedCaseId={ctrl.selectedCase.id}
            masteredIds={ctrl.masteredIds}
            onSelectStage={ctrl.handleSelectStage}
            onSelectCase={ctrl.handleSelectCase}
          />
        )}

        <section className="stage-column">
          <div className="cube-card">
            {/* Floating translucent viewport controls — no bulky top chrome */}
            <div className="viewport-overlay-top">
              <div className="floating-pill-group">
                <button
                  type="button"
                  className={`floating-chip ${ctrl.cameraPreset === 'iso' ? 'active' : ''}`}
                  onClick={() => ctrl.setCameraPreset('iso')}
                >
                  Iso
                </button>
                <button
                  type="button"
                  className={`floating-chip ${ctrl.cameraPreset === 'top' ? 'active' : ''}`}
                  onClick={() => ctrl.setCameraPreset('top')}
                >
                  Topo
                </button>
                <button
                  type="button"
                  className={`floating-chip ${ctrl.cameraPreset === 'back' ? 'active' : ''}`}
                  onClick={() => ctrl.setCameraPreset('back')}
                >
                  Traseira
                </button>
              </div>

              <div className="viewport-overlay-right">
                {ctrl.stageSolvedStatus && (
                  <div className="solved-banner">
                    <CheckCircle2 size={13} />
                    <span>{ctrl.stageSolvedStatus}</span>
                  </div>
                )}

                {ctrl.mode !== 'free' && ctrl.mode !== 'cfop-solve' && (
                  <button
                    type="button"
                    className={`floating-chip single ${ctrl.maskMode === 'pdf' ? 'active' : ''}`}
                    onClick={() => ctrl.setMaskMode(ctrl.maskMode === 'pdf' ? 'full' : 'pdf')}
                    title="Alternar máscara de foco vs cubo completo"
                  >
                    {ctrl.maskMode === 'pdf' ? <Layers size={13} /> : <Eye size={13} />}
                    <span>{ctrl.maskMode === 'pdf' ? 'Foco' : 'Completo'}</span>
                  </button>
                )}
              </div>
            </div>

            <Cube3D
              ref={ctrl.cubeRef}
              cubies={ctrl.cubies}
              stage={ctrl.cubeStageForMask}
              maskMode={ctrl.maskMode}
              activeStepLabel={ctrl.activeStepLabel}
              showDesktopHint={true}
            />

            {/* Integrated Notation Strip + Playback Deck */}
            {ctrl.steps.length > 0 && (
              <div className="stage-deck">
                {ctrl.mode !== 'trainer' && (
                  <div className="deck-notation-row">
                    <div className="deck-notation-scroll">
                      <NotationStrip
                        steps={ctrl.steps}
                        currentStepIndex={ctrl.stepIndex}
                        animatingIndex={ctrl.animatingIndex}
                        onJumpToStep={ctrl.jumpToStep}
                        singleLine={true}
                      />
                    </div>
                    <button
                      type="button"
                      className={`icon-btn sm ${copiedKey === 'active-alg' ? 'active' : ''}`}
                      onClick={() =>
                        copyText(
                          'active-alg',
                          ctrl.mode === 'catalog'
                            ? ctrl.currentAlg.notation
                            : ctrl.steps.map((s) => s.label).join(' ')
                        )
                      }
                      title={copiedKey === 'active-alg' ? 'Copiado!' : 'Copiar algoritmo'}
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                )}

                <div className="player-bar">
                  <div className="player-buttons">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => ctrl.jumpToStep(0)}
                      title="Início"
                    >
                      <SkipBack size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={ctrl.stepBackwardOnce}
                      disabled={ctrl.stepIndex <= 0 || ctrl.isPlaying}
                      title="Voltar 1 lance"
                    >
                      <StepBack size={16} />
                    </button>
                    <button
                      type="button"
                      className="play-main-btn"
                      onClick={ctrl.togglePlayPause}
                      title={ctrl.isPlaying ? 'Pausar' : 'Reproduzir'}
                    >
                      {ctrl.isPlaying ? <Pause size={17} /> : <Play size={17} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={ctrl.stepForwardOnce}
                      disabled={ctrl.stepIndex >= ctrl.steps.length || ctrl.isPlaying}
                      title="Avançar 1 lance"
                    >
                      <StepForward size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => ctrl.jumpToStep(ctrl.steps.length)}
                      title="Final"
                    >
                      <SkipForward size={16} />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${ctrl.loopPlayback ? 'active' : ''}`}
                      onClick={() => ctrl.setLoopPlayback((v) => !v)}
                      title="Repetir"
                    >
                      <Repeat size={15} />
                    </button>
                  </div>

                  <div className="player-progress-info">
                    <span className="mono step-counter">
                      {ctrl.stepIndex}/{ctrl.steps.length}
                    </span>
                    <div className="speed-pills" role="group" aria-label="Velocidade">
                      {SPEED_PRESETS.map((val) => (
                        <button
                          key={val}
                          type="button"
                          className={`speed-pill ${Math.abs(ctrl.speed - val) < 0.05 ? 'active' : ''}`}
                          onClick={() => ctrl.setSpeed(val)}
                        >
                          {val}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right inspector panel */}
        <section className="detail-column">
          {ctrl.mode === 'catalog' && (
            <div className="case-detail-panel">
              <div className="panel-section">
                <div className="detail-header-row">
                  <div className="detail-header-meta">
                    <span className={`stage-badge stage-${ctrl.selectedCase.stage.toLowerCase()}`}>
                      {ctrl.selectedCase.stage}
                    </span>
                    <h2 className="detail-title">
                      {ctrl.selectedCase.code} · {ctrl.selectedCase.name}
                    </h2>
                    <p className="detail-category">{ctrl.selectedCase.category}</p>
                  </div>
                  <button
                    type="button"
                    className={`mastery-toggle-btn ${
                      ctrl.masteredIds.has(ctrl.selectedCase.id) ? 'mastered' : ''
                    }`}
                    onClick={() => ctrl.toggleMastered(ctrl.selectedCase.id)}
                  >
                    <CheckCircle2 size={15} />
                    <span>{ctrl.masteredIds.has(ctrl.selectedCase.id) ? 'Dominado' : 'Dominar'}</span>
                  </button>
                </div>
              </div>

              <div className="panel-section">
                <div className="panel-title-row">
                  <h3>Algoritmos</h3>
                  <span className="pill-badge">{ctrl.selectedCase.algorithms.length}</span>
                </div>

                <div className="alg-list">
                  {ctrl.selectedCase.algorithms.map((alg, idx) => {
                    const active = idx === ctrl.selectedAlgIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`alg-option ${active ? 'active' : ''}`}
                        onClick={() => ctrl.handleSelectAlgIndex(idx)}
                      >
                        <div className="alg-option-top">
                          <span className={`alg-badge ${alg.isMain ? 'main' : ''}`}>
                            {alg.isMain ? 'Principal' : `Alt ${idx}`}
                          </span>
                          {alg.affectsOtherSlots && (
                            <span className="warn-badge" title="Altera outros slots F2L">
                              <AlertTriangle size={11} /> Outros slots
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

              <div className="panel-section compact-section">
                <div className="panel-title-row">
                  <h3>Setup</h3>
                  <div className="setup-actions">
                    <button
                      type="button"
                      className="btn-ghost small"
                      onClick={() => copyText('setup', ctrl.selectedCase.setup)}
                    >
                      <Copy size={12} />
                      {copiedKey === 'setup' ? 'Copiado' : 'Copiar'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary small"
                      onClick={() => ctrl.jumpToStep(0)}
                    >
                      <RotateCcw size={12} />
                      Aplicar
                    </button>
                  </div>
                </div>
                <div className="setup-box mono">{ctrl.selectedCase.setup}</div>
              </div>
            </div>
          )}

          {ctrl.mode === 'cfop-solve' && ctrl.cfopSolveResult && (
            <CfopSolvePanel
              solveResult={ctrl.cfopSolveResult}
              playbackPhase={ctrl.cfopPhase}
              currentStepIndex={ctrl.stepIndex}
              isPlaying={ctrl.isPlaying}
              onGenerateNewScramble={ctrl.handleGenerateNewCfopScramble}
              onApplyCustomScramble={ctrl.loadCfopScramble}
              onAnimateScrambleSetup={ctrl.handleAnimateCfopScramble}
              onGoToScrambledState={ctrl.handleGoToCfopScrambled}
              onTogglePlaySolve={ctrl.handleTogglePlayCfopSolve}
              onJumpToSolveStep={ctrl.handleJumpToCfopStep}
              onPlayStage={ctrl.handlePlayCfopStage}
            />
          )}

          {ctrl.mode === 'trainer' && (
            <TrainerPanel
              currentCase={ctrl.selectedCase}
              masteredIds={ctrl.masteredIds}
              randomAufEnabled={ctrl.randomAufEnabled}
              preAuf={ctrl.trainerPreAuf}
              postAuf={ctrl.trainerPostAuf}
              onToggleRandomAuf={(enabled) => {
                ctrl.setRandomAufEnabled(enabled);
                ctrl.loadCaseIntoCube(ctrl.selectedCase, 0, false, enabled);
              }}
              onLoadCase={(c, useRandomAuf) =>
                ctrl.loadCaseIntoCube(c, 0, false, useRandomAuf ?? ctrl.randomAufEnabled)
              }
              onPlaySolution={() => ctrl.startPlayback(true)}
              onToggleMastered={ctrl.toggleMastered}
              isPlaying={ctrl.isPlaying}
            />
          )}

          {ctrl.mode === 'free' && (
            <FreeModePanel
              history={ctrl.freeHistory}
              isSolved={ctrl.cubeIsSolved}
              keyboardLayout={keyboardLayout}
              lastKeyMove={ctrl.lastMoveToken}
              keyboardPaused={keyboardPaused}
              onChangeKeyboardLayout={setKeyboardLayout}
              onManualMove={ctrl.handleManualMove}
              onUndoMove={ctrl.handleUndoFreeMove}
              onResetCube={ctrl.handleResetFreeCube}
              onScramble={ctrl.handleScrambleFreeCube}
              onLoadCustomAlgorithm={ctrl.handleLoadCustomAlgorithm}
            />
          )}
        </section>
      </main>

      {/* Progressive Disclosure: Notation Guide Modal */}
      {showNotationModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowNotationModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Guia de Notação"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Guia de Notação 3×3</h3>
              <button
                type="button"
                className="icon-btn sm"
                onClick={() => setShowNotationModal(false)}
                aria-label="Fechar"
              >
                <X size={15} />
              </button>
            </div>
            <ul className="legend-list">
              <li>
                <code>( ... )</code> — Triggers agrupados (ex.: <code>(R U R&apos; U&apos;)3</code>)
              </li>
              <li>
                <code>U2&apos; / R2&apos; / M2&apos;</code> — Giro duplo de 180° anti-horário
              </li>
              <li>
                <code>{'{U D\'} / {D U\'}'}</code> — Giro simultâneo de duas camadas (PLLs G)
              </li>
              <li>
                <code>Rw, Fw, Lw, Uw, Dw</code> — Camadas duplas (wide)
              </li>
              <li>
                <code>M, S, E</code> — Camadas centrais (slices) • <code>x, y, z</code> — Rotações
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
