import React, { useEffect, useRef } from 'react';
import { MoveStep } from '../cube/types';

interface NotationStripProps {
  steps: MoveStep[];
  /** Number of steps currently applied (0..steps.length) */
  currentStepIndex: number;
  /** Index of step currently animating (0..steps.length-1), or null */
  animatingIndex: number | null;
  onJumpToStep: (stepCount: number) => void;
  /** Single horizontal scrolling line (ideal for mobile and compact bars) */
  singleLine?: boolean;
}

export const NotationStrip: React.FC<NotationStripProps> = ({
  steps,
  currentStepIndex,
  animatingIndex,
  onJumpToStep,
  singleLine = false,
}) => {
  const activeTokenRef = useRef<HTMLButtonElement | null>(null);

  const focusIndex = animatingIndex !== null ? animatingIndex : currentStepIndex;

  useEffect(() => {
    if (!singleLine || !activeTokenRef.current) return;
    activeTokenRef.current.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [focusIndex, singleLine]);

  if (steps.length === 0) {
    return null;
  }

  return (
    <div
      className={`notation-strip ${singleLine ? 'is-single-line' : ''}`}
      role="list"
      aria-label="Sequência de movimentos"
    >
      {steps.map((step, idx) => {
        const isAnimating = animatingIndex === idx;
        const isDone = idx < currentStepIndex && !isAnimating;
        const isNext = idx === currentStepIndex && animatingIndex === null;
        const isSimultaneous = step.moves.length > 1;
        const isFocusTarget = idx === focusIndex;

        return (
          <React.Fragment key={`${idx}-${step.label}`}>
            {step.groupStart && <span className="notation-paren">(</span>}
            <button
              ref={isFocusTarget ? activeTokenRef : undefined}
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
              title={`Passo ${idx + 1}: ${step.label}`}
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
