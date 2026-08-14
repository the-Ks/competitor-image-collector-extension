import type { Tone } from '../types/ui';
import { Badge } from './Badge';

type StatusBadgeProps = {
  children: string;
  tone?: Tone;
};

export function StatusBadge({ children, tone = 'gray' }: StatusBadgeProps) {
  return <Badge tone={tone} className="status-badge">{children}</Badge>;
}
