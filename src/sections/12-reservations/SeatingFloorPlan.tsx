import type { SeatingOption, SeatingOptionId } from '@/data/types';

interface SeatingFloorPlanProps {
  options: SeatingOption[];
  selected: SeatingOptionId;
  guests: number;
  onSelect: (id: SeatingOptionId) => void;
}

const ZONE_RECTS: Record<
  SeatingOptionId,
  { x: number; y: number; w: number; h: number; labelX: number; labelY: number }
> = {
  'window-seating': { x: 16, y: 16, w: 120, h: 174, labelX: 76, labelY: 96 },
  'intimate-table': { x: 152, y: 16, w: 152, h: 88, labelX: 228, labelY: 54 },
  'chefs-counter': { x: 320, y: 16, w: 144, h: 174, labelX: 392, labelY: 96 },
  'family-table': { x: 152, y: 116, w: 152, h: 94, labelX: 228, labelY: 154 },
};

export function SeatingFloorPlan({
  options,
  selected,
  guests,
  onSelect,
}: SeatingFloorPlanProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-sans uppercase tracking-[0.14em] text-espresso">
          Dining Room Seating Plan (Select Zone)
        </p>
        <span className="text-[11px] text-[var(--text-on-light-muted)]">
          Atelier floor plan
        </span>
      </div>

      {/* Top-down SVG floor plan with accessible radio semantics */}
      <div
        role="radiogroup"
        aria-label="Select dining room seating zone"
        className="rounded-sm border border-[var(--border-gold-subtle)] bg-cream/40 p-3"
      >
        <svg
          viewBox="0 0 480 250"
          className="h-auto w-full select-none"
          role="presentation"
        >
          {/* Room boundary */}
          <rect
            x="6"
            y="6"
            width="468"
            height="238"
            rx="4"
            fill="var(--ivory)"
            stroke="var(--gold)"
            strokeWidth="1"
            strokeOpacity="0.55"
          />

          {/* Window light indicator along left wall */}
          <line
            x1="10"
            y1="26"
            x2="10"
            y2="176"
            stroke="var(--gold)"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <text
            x="22"
            y="231"
            fill="var(--espresso)"
            fillOpacity="0.65"
            fontSize="9"
            letterSpacing="1.5"
          >
            ENTRANCE &amp; COURTYARD WINDOWS
          </text>

          {options.map((opt, idx) => {
            const box = ZONE_RECTS[opt.id];
            const isSelected = selected === opt.id;
            const compatible = guests >= opt.minGuests && guests <= opt.maxGuests;

            return (
              <g
                key={opt.id}
                role="radio"
                tabIndex={isSelected ? 0 : -1}
                aria-checked={isSelected}
                aria-label={`${opt.label} (${opt.minGuests}–${opt.maxGuests} guests)${
                  !compatible ? ' — outside guest count range' : ''
                }`}
                onClick={() => onSelect(opt.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(opt.id);
                  } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    onSelect(options[(idx + 1) % options.length]!.id);
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    onSelect(options[(idx - 1 + options.length) % options.length]!.id);
                  }
                }}
                className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx="4"
                  fill={isSelected ? 'var(--wine)' : 'var(--cream)'}
                  fillOpacity={isSelected ? 0.94 : 0.72}
                  stroke={isSelected ? 'var(--tomato)' : 'var(--gold)'}
                  strokeWidth={isSelected ? 2 : 1}
                />
                <text
                  x={box.labelX}
                  y={box.labelY - 4}
                  textAnchor="middle"
                  fill={isSelected ? 'var(--ivory)' : 'var(--espresso)'}
                  fontSize="12"
                  fontFamily="var(--font-serif)"
                  fontWeight="600"
                >
                  {opt.label}
                </text>
                <text
                  x={box.labelX}
                  y={box.labelY + 13}
                  textAnchor="middle"
                  fill={isSelected ? 'var(--cream)' : 'var(--espresso)'}
                  fillOpacity={isSelected ? 0.9 : 0.7}
                  fontSize="9.5"
                  fontFamily="var(--font-sans)"
                >
                  {opt.minGuests}–{opt.maxGuests} guests
                </text>
                {!compatible && (
                  <text
                    x={box.labelX}
                    y={box.labelY + 27}
                    textAnchor="middle"
                    fill={isSelected ? 'var(--cream)' : 'var(--text-accent-on-light)'}
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    Adjust party size
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Accessible text selector mirror for fast tapping on small screens */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {options.map((opt) => {
            const isSelected = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(opt.id)}
                className={[
                  'min-h-[44px] rounded-sm border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  isSelected
                    ? 'border-wine bg-wine text-ivory'
                    : 'border-[var(--border-gold-subtle)] bg-ivory text-espresso hover:bg-cream',
                ].join(' ')}
              >
                <span className="block font-medium">{opt.label}</span>
                <span className={isSelected ? 'text-cream/85' : 'text-[var(--text-on-light-muted)]'}>
                  {opt.minGuests}–{opt.maxGuests} guests
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
