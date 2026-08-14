import type { ReactNode } from 'react';
import type { Tone } from '../types/ui';

type BadgeProps = {
  children: ReactNode;
  tone?: Tone;
  className?: string;
};

export function Badge({ children, tone = 'gray', className = '' }: BadgeProps) {
  return <span className={`badge badge-${tone}${className ? ` ${className}` : ''}`}>{children}</span>;
}
