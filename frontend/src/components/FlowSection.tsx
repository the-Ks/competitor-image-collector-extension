import type { CSSProperties, ReactNode } from 'react';

type FlowSectionProps = {
  id: string;
  title: string;
  summary: string;
  index: number;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  style?: CSSProperties;
};

export function FlowSection({
  id,
  title,
  summary,
  index,
  children,
  className = '',
  contentClassName = '',
  style,
}: FlowSectionProps) {
  return (
    <section
      id={id}
      className={`panel flow-section ${className}`.trim()}
      style={style}
      aria-labelledby={`${id}-flow-title`}
    >
      <header className="flow-section-header">
        <span>{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h2 id={`${id}-flow-title`}>{title}</h2>
          <p>{summary}</p>
        </div>
      </header>
      <div className={`flow-section-body ${contentClassName}`.trim()}>{children}</div>
    </section>
  );
}
