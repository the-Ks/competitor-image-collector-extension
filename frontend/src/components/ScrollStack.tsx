import type { CSSProperties, ReactNode } from 'react';
import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

type ScrollStackProps = {
  children: ReactNode;
};

type ScrollStackItemProps = {
  id: string;
  title: string;
  summary: string;
  index: number;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  style?: CSSProperties;
};

function motionReduced() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function cssPixelValue(name: string, fallback: number) {
  if (typeof window === 'undefined') return fallback;
  const value = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function ScrollStack({ children }: ScrollStackProps) {
  const stackRef = useRef<HTMLDivElement | null>(null);
  const [tailHeight, setTailHeight] = useState(0);
  const itemCount = Children.count(children);

  const updateGeometry = useCallback(() => {
    if (typeof window === 'undefined') return;
    const stack = stackRef.current;
    if (!stack) return;
    const items = Array.from(stack.querySelectorAll<HTMLElement>(':scope > [data-stack-item="true"]'));
    if (items.length === 0) {
      setTailHeight(0);
      return;
    }

    const topbar = document.querySelector<HTMLElement>('.topbar');
    const topbarBottom = topbar ? topbar.getBoundingClientRect().bottom : cssPixelValue('--topbar-height', 88);
    const startGap = cssPixelValue('--stack-start-gap', 14);
    const layerGap = cssPixelValue('--stack-layer-gap', 38);
    const startTop = Math.round(topbarBottom + startGap);

    items.forEach((item, index) => {
      item.style.setProperty('--stack-top', `${startTop + index * layerGap}px`);
      item.style.setProperty('--stack-z', `${20 + index}`);
      item.style.setProperty('--stack-index', String(index));
    });

    const lastIndex = items.length - 1;
    const lastItem = items[lastIndex];
    const finalTargetTop = startTop + lastIndex * layerGap;
    const safetyMargin = cssPixelValue('--stack-tail-safety', 96);
    const lastHeight = lastItem.getBoundingClientRect().height;
    const availableViewport = Math.max(96, window.innerHeight - finalTargetTop - 24);
    const finalItemVisibleHeight = Math.min(lastHeight, availableViewport);
    const requiredTailHeight = Math.max(0, window.innerHeight - finalTargetTop - finalItemVisibleHeight + safetyMargin);

    setTailHeight(Math.ceil(requiredTailHeight));
  }, []);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack || typeof window === 'undefined') return undefined;
    updateGeometry();

    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            updateGeometry();
          });
    resizeObserver?.observe(stack);
    stack.querySelectorAll<HTMLElement>(':scope > [data-stack-item="true"]').forEach((item) => resizeObserver?.observe(item));

    window.addEventListener('resize', updateGeometry);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateGeometry);
    };
  }, [itemCount, updateGeometry]);

  return (
    <div ref={stackRef} className="scroll-stack" data-testid="content-scroll-stack" data-stack-count={itemCount}>
      {children}
      <div
        className="scroll-stack-runway"
        aria-hidden="true"
        data-stack-runway="true"
        style={{ height: tailHeight }}
      />
    </div>
  );
}

export function ScrollStackItem({
  id,
  title,
  summary,
  index,
  children,
  className = '',
  contentClassName = '',
  style: itemStyle,
}: ScrollStackItemProps) {
  const location = useLocation();
  const stackStyle = {
    '--stack-index': String(index),
    '--stack-z': String(20 + index),
    '--stack-top': `calc(var(--stack-start-offset) + ${index * 38}px)`,
    '--stack-scale': '1',
  } as CSSProperties;

  const scrollToSelf = () => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: motionReduced() ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `${location.pathname}${location.search}#${id}`);
  };

  return (
    <section
      id={id}
      className={`scroll-stack-item ${className}`.trim()}
      style={{ ...stackStyle, ...itemStyle }}
      data-stack-item="true"
      aria-labelledby={`${id}-stack-title`}
    >
      <button type="button" className="scroll-stack-handle" onClick={scrollToSelf}>
        <span>{String(index + 1).padStart(2, '0')}</span>
        <strong id={`${id}-stack-title`}>{title}</strong>
        <em>{summary}</em>
      </button>
      <div className={`scroll-stack-body ${contentClassName}`.trim()}>{children}</div>
    </section>
  );
}
