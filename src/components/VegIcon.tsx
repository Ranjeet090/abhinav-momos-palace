interface VegIconProps {
  label?: string;
  size?: 'sm' | 'md';
}

export function VegIcon({ label, size = 'sm' }: VegIconProps) {
  const box = size === 'sm' ? 'w-4 h-4 rounded-[4px]' : 'w-[18px] h-[18px] rounded-[4px]';
  const dot = size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5';

  return (
    <span
      className="inline-flex items-center gap-1.5"
      title="100% Pure Vegetarian"
      aria-label="100% Pure Vegetarian"
    >
      <span
        className={`${box} inline-flex shrink-0 items-center justify-center border-[1.5px] border-emerald-700 bg-white`}
      >
        <span className={`${dot} rounded-full bg-emerald-700`} />
      </span>
      {label ? (
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-forest">
          {label}
        </span>
      ) : null}
    </span>
  );
}
