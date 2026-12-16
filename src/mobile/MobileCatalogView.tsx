import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ListChecks,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  SkipBack,
  StepBack,
  StepForward,
  X,
} from 'lucide-react';
import { CubeController } from '../hooks/useCubeController';
import { StageKey } from '../cube/types';
import { CASES_BY_STAGE } from '../data';
import { NotationStrip } from '../components/NotationStrip';
import { CaseDiagramSVG } from '../components/CaseDiagramSVG';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileCatalogViewProps {
  ctrl: CubeController;
}

const STAGES: { key: StageKey; label: string; count: number }[] = [
  { key: 'F2L', label: 'F2L', count: 41 },
  { key: 'OLL', label: 'OLL', count: 57 },
  { key: 'PLL', label: 'PLL', count: 21 },
];

export const MobileCatalogView: React.FC<MobileCatalogViewProps> = ({ ctrl }) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [masteryFilter, setMasteryFilter] = useState<'ALL' | 'PENDING' | 'MASTERED'>('ALL');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const stageCases = CASES_BY_STAGE[ctrl.activeStage];
  const isMastered = ctrl.masteredIds.has(ctrl.selectedCase.id);

  const masteredByStage = useMemo<Record<StageKey, number>>(
    () => ({
      F2L: CASES_BY_STAGE.F2L.filter((c) => ctrl.masteredIds.has(c.id)).length,
      OLL: CASES_BY_STAGE.OLL.filter((c) => ctrl.masteredIds.has(c.id)).length,
      PLL: CASES_BY_STAGE.PLL.filter((c) => ctrl.masteredIds.has(c.id)).length,
    }),
    [ctrl.masteredIds]
  );

  const masteredInStage = masteredByStage[ctrl.activeStage];
  const masteredRatio = stageCases.length > 0 ? (masteredInStage / stageCases.length) * 100 : 0;
  const masteredPercent = Math.round(masteredRatio);
  const isStageComplete = stageCases.length > 0 && masteredInStage === stageCases.length;

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stageCases.filter((c) => {
      if (masteryFilter === 'MASTERED' && !ctrl.masteredIds.has(c.id)) return false;
      if (masteryFilter === 'PENDING' && ctrl.masteredIds.has(c.id)) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [stageCases, query, masteryFilter, ctrl.masteredIds]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1300);
  };

  return (
    <div className="m-dock-content">
      {/* Compact Case Switcher Row */}
      <div className="m-case-bar">
        <button
          type="button"
          className="m-step-case-btn"
          onClick={() => ctrl.handleStepCaseRelative(-1)}
          aria-label="Caso anterior"
        >
          <ChevronLeft size={18} />
        </button>

        <button
          type="button"
          className="m-case-selector-pill"
          onClick={() => setPickerOpen(true)}
        >
          <span className={`m-stage-dot stage-${ctrl.selectedCase.stage.toLowerCase()}`}>
            {ctrl.selectedCase.stage}
          </span>
          <span className="m-case-selector-text">
            <strong>{ctrl.selectedCase.code}</strong> · {ctrl.selectedCase.name}
          </span>
          <ChevronDown size={15} className="m-chevron" />
        </button>

        <button
          type="button"
          className="m-step-case-btn"
          onClick={() => ctrl.handleStepCaseRelative(1)}
          aria-label="Próximo caso"
        >
          <ChevronRight size={18} />
        </button>

        <button
          type="button"
          className={`m-mastery-btn ${isMastered ? 'mastered' : ''}`}
          onClick={() => ctrl.toggleMastered(ctrl.selectedCase.id)}
          aria-label={isMastered ? 'Remover dos dominados' : 'Marcar como dominado'}
        >
          <CheckCircle2 size={18} />
        </button>
      </div>

      {/* Single-line Auto-Scrolling Notation Strip */}
      {ctrl.steps.length > 0 && (
        <div className="m-notation-row">
          <div className="m-notation-scroll">
            <NotationStrip
              steps={ctrl.steps}
              currentStepIndex={ctrl.stepIndex}
              animatingIndex={ctrl.animatingIndex}
              onJumpToStep={ctrl.jumpToStep}
              singleLine={true}
            />
          </div>
          <span className="m-step-badge mono">
            {ctrl.stepIndex}/{ctrl.steps.length}
          </span>
        </div>
      )}

      {/* Thumb-Zone Playback Bar */}
      <div className="m-player-row">
        <button
          type="button"
          className="m-ctrl-btn"
          onClick={() => ctrl.jumpToStep(0)}
          aria-label="Reiniciar setup"
        >
          <SkipBack size={17} />
        </button>
        <button
          type="button"
          className="m-ctrl-btn"
          onClick={ctrl.stepBackwardOnce}
          disabled={ctrl.stepIndex <= 0 || ctrl.isPlaying}
          aria-label="Voltar um movimento"
        >
          <StepBack size={18} />
        </button>
        <button
          type="button"
          className="m-play-btn"
          onClick={ctrl.togglePlayPause}
          aria-label={ctrl.isPlaying ? 'Pausar' : 'Reproduzir'}
        >
          {ctrl.isPlaying ? <Pause size={21} /> : <Play size={21} />}
        </button>
        <button
          type="button"
          className="m-ctrl-btn"
          onClick={ctrl.stepForwardOnce}
          disabled={ctrl.stepIndex >= ctrl.steps.length || ctrl.isPlaying}
          aria-label="Avançar um movimento"
        >
          <StepForward size={18} />
        </button>
        <button
          type="button"
          className={`m-ctrl-btn speed-chip mono ${ctrl.speed !== 1 ? 'active' : ''}`}
          onClick={ctrl.cycleSpeed}
          aria-label="Alternar velocidade"
        >
          {ctrl.speed}×
        </button>
        <button
          type="button"
          className={`m-ctrl-btn ${ctrl.loopPlayback ? 'active' : ''}`}
          onClick={() => ctrl.setLoopPlayback((v) => !v)}
          aria-label="Repetir em loop"
        >
          <Repeat size={16} />
        </button>
        <button
          type="button"
          className="m-ctrl-btn accent-subtle"
          onClick={() => setDetailsOpen(true)}
          aria-label="Ver algoritmos e setup"
        >
          <ListChecks size={17} />
        </button>
      </div>

      {/* Bottom Sheet: Visual Case Catalog Picker */}
      <MobileBottomSheet
        open={pickerOpen}
        title="Catálogo CFOP"
        subtitle={`${masteredInStage}/${stageCases.length} dominados em ${ctrl.activeStage} (${masteredPercent}%)`}
        onClose={() => setPickerOpen(false)}
        tall={true}
      >
        <div className="m-stage-segment">
          {STAGES.map((st) => (
            <button
              key={st.key}
              type="button"
              className={`m-seg-btn stage-${st.key.toLowerCase()} ${
                ctrl.activeStage === st.key ? 'active' : ''
              }`}
              onClick={() => {
                setQuery('');
                ctrl.handleSelectStage(st.key);
              }}
            >
              <span>{st.label}</span>
              <small>
                {masteredByStage[st.key]}/{st.count}
              </small>
            </button>
          ))}
        </div>

        <div
          className={`m-stage-mastery stage-${ctrl.activeStage.toLowerCase()} ${
            isStageComplete ? 'is-complete' : ''
          }`}
        >
          <div className="m-stage-mastery-row">
            <span className="m-stage-mastery-label">
              <CheckCircle2 size={13} className="m-stage-mastery-icon" />
              <span>{ctrl.activeStage} dominados</span>
            </span>
            <span className="m-stage-mastery-values">
              <strong>
                {masteredInStage}/{stageCases.length}
              </strong>
              <span className="m-stage-mastery-pct">{masteredPercent}%</span>
            </span>
          </div>
          <div
            className="m-stage-progress-track"
            role="progressbar"
            aria-valuenow={masteredInStage}
            aria-valuemin={0}
            aria-valuemax={stageCases.length}
            aria-label={`Progresso de domínio em ${ctrl.activeStage}`}
          >
            <div
              className={`progress-bar-fill stage-${ctrl.activeStage.toLowerCase()}`}
              style={{ width: `${masteredRatio}%` }}
            />
          </div>
        </div>

        <div className="m-picker-filters">
          <div className="m-search-wrap">
            <Search size={15} className="m-search-icon" />
            <input
              type="search"
              className="m-search-input"
              placeholder={`Buscar ${ctrl.activeStage}...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="m-search-clear"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="m-filter-pills">
            {(['ALL', 'PENDING', 'MASTERED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={`m-filter-pill ${masteryFilter === f ? 'active' : ''}`}
                onClick={() => setMasteryFilter(f)}
              >
                {f === 'ALL' ? 'Todos' : f === 'PENDING' ? 'Pendentes' : 'Dominados'}
              </button>
            ))}
          </div>
        </div>

        <div className="m-case-grid">
          {filteredCases.map((c) => {
            const selected = c.id === ctrl.selectedCase.id;
            const mastered = ctrl.masteredIds.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={`m-case-card ${selected ? 'selected' : ''} ${mastered ? 'mastered' : ''}`}
                onClick={() => {
                  ctrl.handleSelectCase(c);
                  setPickerOpen(false);
                }}
              >
                <CaseDiagramSVG cfopCase={c} size={52} />
                <div className="m-case-card-code">
                  <span>{c.code}</span>
                  {mastered && <CheckCircle2 size={12} className="mastered-icon" />}
                </div>
                <span className="m-case-card-name">{c.name}</span>
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>

      {/* Bottom Sheet: Algorithms & Setup Details */}
      <MobileBottomSheet
        open={detailsOpen}
        title={`${ctrl.selectedCase.code} · ${ctrl.selectedCase.name}`}
        subtitle={ctrl.selectedCase.category}
        onClose={() => setDetailsOpen(false)}
      >
        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Algoritmos ({ctrl.selectedCase.algorithms.length})</span>
          </div>
          <div className="m-alg-list">
            {ctrl.selectedCase.algorithms.map((alg, idx) => {
              const active = idx === ctrl.selectedAlgIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`m-alg-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    ctrl.handleSelectAlgIndex(idx);
                    setDetailsOpen(false);
                  }}
                >
                  <div className="m-alg-item-top">
                    <span className={`alg-badge ${alg.isMain ? 'main' : ''}`}>
                      {alg.isMain ? 'Principal' : `Alt ${idx}`}
                    </span>
                    {alg.affectsOtherSlots && (
                      <span className="warn-badge">
                        <AlertTriangle size={11} /> Outros slots
                      </span>
                    )}
                  </div>
                  <code className="mono m-alg-code">{alg.notation}</code>
                  {alg.note && <span className="alg-note">{alg.note}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="m-sheet-section">
          <div className="m-sheet-section-head">
            <span>Setup</span>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn-ghost small"
                onClick={() => copyText('m-setup', ctrl.selectedCase.setup)}
              >
                <Copy size={13} />
                {copiedKey === 'm-setup' ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                className="btn-secondary small"
                onClick={() => {
                  ctrl.jumpToStep(0);
                  setDetailsOpen(false);
                }}
              >
                <RotateCcw size={13} />
                Aplicar
              </button>
            </div>
          </div>
          <div className="setup-box mono">{ctrl.selectedCase.setup}</div>
        </div>
      </MobileBottomSheet>
    </div>
  );
};
