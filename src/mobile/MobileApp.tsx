import React from 'react';
import {
  BookOpen,
  Box,
  Camera,
  CheckCircle2,
  Eye,
  GraduationCap,
  Layers,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Cube3D } from '../components/Cube3D';
import { AppMode, CubeController } from '../hooks/useCubeController';
import { MobileCatalogView } from './MobileCatalogView';
import { MobileSolveView } from './MobileSolveView';
import { MobileTrainerView } from './MobileTrainerView';
import { MobileFreeView } from './MobileFreeView';

interface MobileAppProps {
  ctrl: CubeController;
}

const CAMERA_LABEL: Record<'iso' | 'top' | 'back', string> = {
  iso: 'Iso',
  top: 'Topo',
  back: 'Trás',
};

const NAV_ITEMS: { mode: AppMode; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { mode: 'catalog', label: 'Catálogo', icon: BookOpen },
  { mode: 'cfop-solve', label: 'Solve', icon: Sparkles },
  { mode: 'trainer', label: 'Treino', icon: GraduationCap },
  { mode: 'free', label: 'Livre', icon: Sliders },
];

/**
 * Dedicated Mobile App Shell (100dvh native layout, thumb-zone dock, bottom tab bar).
 * Completely separate from DesktopApp — no keyboard event listeners or PC-only features.
 */
export const MobileApp: React.FC<MobileAppProps> = ({ ctrl }) => {
  return (
    <div className="m-shell">
      {/* Compact Native Top Bar */}
      <header className="m-topbar">
        <div className="m-brand">
          <div className="m-brand-logo">
            <Box size={16} />
          </div>
          <span className="m-brand-title">CFOP 3D</span>
        </div>

        <div className="m-topbar-right">
          <span className="m-mastery-pill">
            <CheckCircle2 size={13} />
            {ctrl.masteredIds.size}/119
          </span>
          <button
            type="button"
            className={`m-icon-btn ${ctrl.soundEnabled ? 'active' : ''}`}
            onClick={() => ctrl.setSoundEnabled((v) => !v)}
            aria-label={ctrl.soundEnabled ? 'Silenciar som' : 'Ativar som'}
          >
            {ctrl.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      {/* Hero 3D Cube Stage */}
      <main className="m-stage">
        <div className="m-stage-overlay-top">
          <div>
            {ctrl.stageSolvedStatus && (
              <span className="m-solved-pill">
                <CheckCircle2 size={12} />
                {ctrl.stageSolvedStatus}
              </span>
            )}
          </div>

          <div className="m-stage-pills">
            {ctrl.mode !== 'free' && ctrl.mode !== 'cfop-solve' && (
              <button
                type="button"
                className={`m-float-btn ${ctrl.maskMode === 'pdf' ? 'active' : ''}`}
                onClick={() => ctrl.setMaskMode(ctrl.maskMode === 'pdf' ? 'full' : 'pdf')}
                aria-label="Alternar foco de cores"
              >
                {ctrl.maskMode === 'pdf' ? <Layers size={14} /> : <Eye size={14} />}
              </button>
            )}
            <button
              type="button"
              className="m-float-btn"
              onClick={ctrl.cycleCameraPreset}
              aria-label="Trocar ângulo da câmera"
            >
              <Camera size={14} />
              <span>{CAMERA_LABEL[ctrl.cameraPreset]}</span>
            </button>
          </div>
        </div>

        <Cube3D
          ref={ctrl.cubeRef}
          cubies={ctrl.cubies}
          stage={ctrl.cubeStageForMask}
          maskMode={ctrl.maskMode}
          activeStepLabel={ctrl.activeStepLabel}
          showDesktopHint={false}
        />
      </main>

      {/* Thumb-Zone Interactive Dock */}
      <section className="m-dock" aria-label="Controles do modo ativo">
        {ctrl.mode === 'catalog' && <MobileCatalogView ctrl={ctrl} />}
        {ctrl.mode === 'cfop-solve' && <MobileSolveView ctrl={ctrl} />}
        {ctrl.mode === 'trainer' && <MobileTrainerView ctrl={ctrl} />}
        {ctrl.mode === 'free' && <MobileFreeView ctrl={ctrl} />}
      </section>

      {/* Native Mobile Bottom Tab Bar */}
      <nav className="m-tabbar" aria-label="Navegação principal">
        {NAV_ITEMS.map(({ mode, label, icon: Icon }) => {
          const active = ctrl.mode === mode;
          return (
            <button
              key={mode}
              type="button"
              className={`m-tab ${active ? 'active' : ''}`}
              onClick={() => ctrl.handleModeChange(mode)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
