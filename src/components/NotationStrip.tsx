import React from 'react';
import { MoveStep } from '../cube/types';

interface NotationStripProps {
  steps: MoveStep[];
  /** Number of steps currently applied (0..steps.length) */
  currentStepIndex: number;
  /** Index of step currently animating (0..steps.length-1), or null */
  animatingIndex: number | null;
  onJumpToStep: (stepCount: number) => void;
}

export const NotationStrip: React.FC<NotationStripProps> = ({
  steps,
  currentStepIndex,
  animatingIndex,
  onJumpToStep,
}) => {
  if (steps.length === 0) {
    return <div className="notation-empty">Nenhum movimento carregado.</div>;
  }

  return (
    <div className="notation-strip" role="list" aria-label="Sequência de movimentos">
      {steps.map((step, idx) => {
        const isAnimating = animatingIndex === idx;
        const isDone = idx < currentStepIndex && !isAnimating;
        const isNext = idx === currentStepIndex && animatingIndex === null;
        const isSimultaneous = step.moves.length > 1;

        return (
          <React.Fragment key={`${idx}-${step.label}`}>
            {step.groupStart && <span className="notation-paren">(</span>}
            <button
              type="button"
              className={[
                'notation-token',
                isAnimating ? 'is-active' : '',
                isDone ? 'is-done' : '',
                isNext ? 'is-next' : '',
                isSimultaneous ? 'is-simultaneous' : '',
                step.groupIndex !== undefined ? 'in-trigger' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onJumpToStep(idx + 1)}
              title={`Ir para o passo ${idx + 1}: ${step.label}`}
            >
              {step.label}
            </button>
            {step.groupEnd && (
              <span className="notation-paren">
                )
                {step.groupRepeatTotal && step.groupRepeatIndex === step.groupRepeatTotal ? (
                  <sup className="notation-repeat-badge">×{step.groupRepeatTotal}</sup>
                ) : null}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

