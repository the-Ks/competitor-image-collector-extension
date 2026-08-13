import type { Tone } from '../types/ui';

type KpiCardProps = {
  label: string;
  value: string;
  delta: string;
  tone: Tone;
};

export function KpiCard({ label, value, delta, tone }: KpiCardProps) {
  return (
    <article className={`kpi-card kpi-${tone}`} aria-label={`${label} ${value}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{delta}</small>
    </article>
  );
}
