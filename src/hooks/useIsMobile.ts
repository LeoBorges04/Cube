import { useEffect, useState } from 'react';

const MOBILE_MAX_WIDTH = 820;

function detectMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const narrowViewport = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`).matches;
  const coarsePointerCompact = window.matchMedia('(pointer: coarse) and (max-width: 1024px)').matches;
  return narrowViewport || coarsePointerCompact;
}

/**
 * Determines whether the user should receive the dedicated Mobile App experience
 * (touch-first, bottom-tabbed, zero PC/keyboard features) vs the Desktop Studio.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobile());

  useEffect(() => {
    const mqWidth = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
    const mqCoarse = window.matchMedia('(pointer: coarse) and (max-width: 1024px)');

    const update = () => setIsMobile(detectMobile());
    update();

    mqWidth.addEventListener('change', update);
    mqCoarse.addEventListener('change', update);
    window.addEventListener('resize', update);

    return () => {
      mqWidth.removeEventListener('change', update);
      mqCoarse.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return isMobile;
}
