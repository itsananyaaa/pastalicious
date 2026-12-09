export interface RailSection {
  id: string;
  label: string;
}

export const RAIL_SECTIONS: RailSection[] = [
  { id: 'hero', label: 'Table of Art' },
  { id: 'build-table', label: 'Build Table' },
  { id: 'art-of-pasta', label: 'Art of Pasta' },
  { id: 'experience-gallery', label: 'Gallery' },
  { id: 'pasta-reel', label: 'Signature Reel' },
  { id: 'dessert-room', label: 'Desserts' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'menu-book', label: 'Menu Book' },
  { id: 'inside-kitchen', label: 'Kitchen' },
  { id: 'atmosphere', label: 'Atmosphere' },
  { id: 'offers', label: 'Experiences' },
  { id: 'reservations', label: 'Reservations' },
];

interface ProgressRailProps {
  activeSectionId: string;
}

export function ProgressRail({ activeSectionId }: ProgressRailProps) {
  return (
    <aside
      aria-label="Section progress navigation"
      className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 xl:flex flex-col items-end gap-2.5"
    >
      {RAIL_SECTIONS.map((sec) => {
        const active = activeSectionId === sec.id;
        return (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            aria-label={sec.label}
            aria-current={active ? 'true' : undefined}
            className="group flex items-center gap-2.5 py-0.5"
          >
            <span
              className={[
                'rounded-sm bg-espresso/90 px-2 py-0.5 text-[10px] font-sans uppercase tracking-[0.16em] text-ivory opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100',
                active ? 'border border-[var(--border-gold-strong)]' : '',
              ].join(' ')}
            >
              {sec.label}
            </span>
            <span
              className={[
                'block rounded-full transition-all duration-300',
                active
                  ? 'h-2.5 w-2.5 bg-tomato ring-2 ring-gold'
                  : 'h-1.5 w-1.5 bg-gold/55 group-hover:bg-gold',
              ].join(' ')}
            />
          </a>
        );
      })}
    </aside>
  );
}
