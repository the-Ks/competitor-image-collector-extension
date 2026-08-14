import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { sectionsForPath } from '../navigation';

function motionReduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SectionTrail() {
  const location = useLocation();
  const items = useMemo(() => sectionsForPath(location.pathname), [location.pathname]);
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const currentRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (items.length === 0) return undefined;
    let frame = 0;
    const compute = () => {
      const threshold = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--section-trail-threshold')) || 132;
      const next = items
        .filter((item) => {
          const element = document.getElementById(item.id);
          return element ? element.getBoundingClientRect().top < threshold : false;
        })
        .map((item) => item.id);
      setPassedIds((current) => (current.join('|') === next.join('|') ? current : next));
    };
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        compute();
      });
    };
    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(schedule, {
            threshold: [0, 1],
            rootMargin: '-128px 0px 0px 0px',
          })
        : null;
    items.forEach((item) => {
      const element = document.getElementById(item.id);
      if (element) observer?.observe(element);
    });
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [items]);

  const visibleItems = items.filter((item) => passedIds.includes(item.id));
  const currentId = visibleItems.at(-1)?.id;

  useEffect(() => {
    if (typeof currentRef.current?.scrollIntoView !== 'function') return;
    currentRef.current.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [currentId]);

  const jumpTo = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: motionReduced() ? 'auto' : 'smooth', block: 'start' });
    }
    window.history.replaceState(null, '', `${location.pathname}${location.search}#${id}`);
  };

  return (
    <nav className={`section-trail${visibleItems.length > 0 ? ' visible' : ''}`} aria-label="已浏览模块导航">
      <span>已浏览</span>
      <div className="section-trail-list">
        {visibleItems.map((item) => (
          <button
            key={item.id}
            ref={item.id === currentId ? currentRef : undefined}
            type="button"
            aria-current={item.id === currentId ? 'true' : undefined}
            onClick={() => jumpTo(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
