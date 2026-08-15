import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';

export type CardDetail = {
  title: string;
  items: { label: string; value: string }[];
  conclusion: string;
  to?: string;
};

type CardDetailPopoverProps = {
  children: ReactNode;
  detail?: CardDetail;
  className?: string;
};

type Position = {
  top: number;
  left: number;
};

const popoverWidth = 340;
const viewportGap = 14;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function supportsHover() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function CardDetailPopover({ children, detail, className = '' }: CardDetailPopoverProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 });

  const clearTimers = () => {
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    openTimerRef.current = null;
    closeTimerRef.current = null;
  };

  const placePopover = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const maxLeft = Math.max(viewportGap, window.innerWidth - popoverWidth - viewportGap);
    const preferredRight = rect.right + 12;
    const preferredLeft = rect.left - popoverWidth - 12;
    const left = preferredRight + popoverWidth <= window.innerWidth - viewportGap ? preferredRight : clamp(preferredLeft, viewportGap, maxLeft);
    const top = clamp(rect.top, viewportGap, Math.max(viewportGap, window.innerHeight - 260));
    setPosition({ top, left });
  };

  const openNow = (nextPinned = pinned) => {
    if (!detail) return;
    clearTimers();
    placePopover();
    setOpen(true);
    setPinned(nextPinned);
  };

  const scheduleHoverOpen = () => {
    clearTimers();
    openTimerRef.current = window.setTimeout(() => openNow(false), 200);
  };

  const requestOpen = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!detail || (event.pointerType !== 'mouse' && !supportsHover())) return;
    scheduleHoverOpen();
  };

  const requestMouseOpen = () => {
    if (!detail) return;
    scheduleHoverOpen();
  };

  const requestClose = () => {
    clearTimers();
    if (pinned) return;
    closeTimerRef.current = window.setTimeout(() => setOpen(false), 140);
  };

  const closeNow = () => {
    clearTimers();
    setPinned(false);
    setOpen(false);
  };

  const togglePinned = () => {
    if (!detail) return;
    if (open && pinned) closeNow();
    else openNow(true);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      togglePinned();
    }
    if (event.key === 'Escape') closeNow();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      closeNow();
    };
    const onKeyDownGlobal = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') closeNow();
    };
    const onResize = () => placePopover();
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDownGlobal);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDownGlobal);
      window.removeEventListener('resize', onResize);
    };
    // The listeners need the latest open/pinned state but should not re-run on every timer callback recreation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pinned]);

  useEffect(() => () => clearTimers(), []);

  return (
    <>
      <div
        ref={triggerRef}
        className={`interactive-card-shell${open ? ' is-detail-open' : ''}${pinned ? ' is-detail-pinned' : ''}${className ? ` ${className}` : ''}`}
        tabIndex={detail ? 0 : undefined}
        aria-haspopup={detail ? 'dialog' : undefined}
        aria-expanded={detail ? open : undefined}
        onPointerEnter={requestOpen}
        onMouseEnter={requestMouseOpen}
        onPointerLeave={requestClose}
        onFocus={() => openNow(false)}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node)) return;
          requestClose();
        }}
        onClick={togglePinned}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
      {open && detail
        ? createPortal(
            <aside
              ref={popoverRef}
              className={`card-detail-popover${pinned ? ' pinned' : ''}`}
              role="dialog"
              aria-label={`${detail.title}详情`}
              style={{ top: position.top, left: position.left, width: popoverWidth }}
              onPointerEnter={() => {
                clearTimers();
                setOpen(true);
              }}
              onPointerLeave={requestClose}
            >
              <div className="card-detail-heading">
                <strong>{detail.title}</strong>
                <button type="button" className="icon-button small-icon-button" onClick={closeNow} aria-label="关闭浮窗详情">
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              <dl className="card-detail-list">
                {detail.items.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
              <p>{detail.conclusion}</p>
              {detail.to ? (
                <Link className="card-detail-link" to={detail.to}>
                  查看全部 <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : null}
            </aside>,
            document.body,
          )
        : null}
    </>
  );
}
