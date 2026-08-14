import type { CSSProperties, ReactNode } from 'react';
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
};

function motionReduced() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ScrollStack({ children }: ScrollStackProps) {
  return (
    <div className="scroll-stack" data-testid="content-scroll-stack">
      {children}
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
}: ScrollStackItemProps) {
  const location = useLocation();
  const style = {
    '--stack-index': String(index),
    '--stack-z': String(20 + index),
    '--stack-top': `calc(var(--stack-start-offset) + ${index * 40}px)`,
    '--stack-scale': String(1 - index * 0.004),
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
      style={style}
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
