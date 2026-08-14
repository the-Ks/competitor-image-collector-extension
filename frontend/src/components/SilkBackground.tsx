/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import Silk from './Silk';

export type SilkPresentationMode = 'login' | 'app';

export const SILK_PRESENTATION_CONFIGS: Record<
  SilkPresentationMode,
  {
    speed: number;
    scale: number;
    color: string;
    noiseIntensity: number;
    rotation: number;
  }
> = {
  login: {
    speed: 1.5,
    scale: 1.2,
    color: '#C9C9C5',
    noiseIntensity: 0.3,
    rotation: 0.2,
  },
  app: {
    speed: 0.5,
    scale: 1.1,
    color: '#D1D1CD',
    noiseIntensity: 0.24,
    rotation: 0.2,
  },
};

function canRenderWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function SilkBackground({ mode = 'login' }: { mode?: SilkPresentationMode }) {
  const [webglReady] = useState(() => canRenderWebGL());
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [pageHidden, setPageHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState === 'hidden',
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(motion.matches);
    const syncVisibility = () => setPageHidden(document.visibilityState === 'hidden');
    motion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      motion.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  const paused = reducedMotion || pageHidden;
  const config = SILK_PRESENTATION_CONFIGS[mode];

  return (
    <div
      className={`silk-background${webglReady ? '' : ' silk-background-fallback'}`}
      aria-hidden="true"
      data-testid="silk-background"
      data-mode={mode}
      data-speed={config.speed}
      data-scale={config.scale}
      data-noise-intensity={config.noiseIntensity}
      data-webgl={webglReady ? 'true' : 'false'}
      data-paused={paused ? 'true' : 'false'}
    >
      <div className="silk-canvas-layer" data-testid="silk-canvas-layer">
        {webglReady ? (
          <Silk {...config} paused={paused} />
        ) : (
          <div className="silk-static-fallback" />
        )}
      </div>
    </div>
  );
}
