import { useEffect, useState } from 'react';
import Silk from './Silk';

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

export function SilkBackground() {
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

  return (
    <div
      className={`silk-background${webglReady ? '' : ' silk-background-fallback'}`}
      aria-hidden="true"
      data-testid="silk-background"
      data-webgl={webglReady ? 'true' : 'false'}
      data-paused={reducedMotion || pageHidden ? 'true' : 'false'}
    >
      {webglReady ? (
        <Silk speed={0.8} scale={1.15} color="#E8E8E4" noiseIntensity={0.3} rotation={0.2} paused={reducedMotion || pageHidden} />
      ) : (
        <div className="silk-static-fallback" />
      )}
    </div>
  );
}
