import logo from '../assets/brand/guanlan-logo.png';

type BrandMarkProps = {
  className?: string;
  compact?: boolean;
};

export function BrandMark({ className = '', compact = false }: BrandMarkProps) {
  const classes = ['brand-mark', compact ? 'brand-mark-compact' : '', className].filter(Boolean).join(' ');

  return (
    <div className={classes} aria-label="商海观澜，电商情报工作台">
      <img className="brand-mark-image" src={logo} alt="" aria-hidden="true" />
      <span className="brand-mark-copy">
        <strong>商海观澜</strong>
        <span>电商情报工作台</span>
      </span>
    </div>
  );
}
