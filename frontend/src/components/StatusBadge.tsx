import type { Tone } from '../types/ui';

type StatusBadgeProps = {
  children: string;
  tone?: Tone;
};

export function StatusBadge({ children, tone = 'gray' }: StatusBadgeProps) {
  return <span className={`status-badge status-badge-${tone}`}>{children}</span>;
}
