import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';

type FilterPopoverProps = {
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  children: ReactNode;
};

export function FilterPopover({ label, count, open, onToggle, onClose, children }: FilterPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, open]);

  return (
    <div className="filter-popover" ref={ref}>
      <button type="button" className="secondary-button filter-button" aria-expanded={open} onClick={onToggle}>
        {count > 0 ? `${label} ${count}` : label}
      </button>
      {open ? (
        <div className="filter-panel" role="dialog" aria-label={`${label}面板`}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
