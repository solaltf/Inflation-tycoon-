// Petites icônes SVG colorées (KPI, leviers, panneaux) : dessinées à la main, aucune ressource externe.

export type IconName =
  | 'inflation'
  | 'briefcase'
  | 'percent'
  | 'growth'
  | 'people'
  | 'target'
  | 'shield'
  | 'tag'
  | 'coin'
  | 'gauge'
  | 'scale'
  | 'factory'
  | 'bank'
  | 'budget'
  | 'worker'
  | 'tools'
  | 'calendar'
  | 'alert'
  | 'chart'
  | 'trophy'
  | 'cards'
  | 'close';

const P: Record<IconName, string> = {
  inflation: 'M3 20h18M5 17v-4M9 17V9M13 17v-6M17 17V6M4 11l5-5 4 3 7-6M15 3h5v5',
  briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16M11 12h2v2h-2z',
  percent: 'M6 18L18 6M7.5 9.5a2 2 0 100-4 2 2 0 000 4zM16.5 18.5a2 2 0 100-4 2 2 0 000 4z',
  growth: 'M3 20h18M5 17v-3M9 17v-5M13 17v-7M17 17V7M4 12l5-4 4 2 6-6M15 4h4v4',
  people: 'M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M12 14.6c1-.4 2.5-.6 4-.6 3.3 0 6 2.7 6 6',
  target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12l8-8M17 3v4h4',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  coin: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v10M9.5 9.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 1.6-2.5 2-2.5.9-2.5 2 1.1 2 2.5 2 2.5-.8 2.5-2',
  gauge: 'M4 17a8 8 0 1116 0M12 17l4-6M3 17h2M19 17h2',
  scale: 'M12 4v16M6 20h12M4 8h16M4 8l-2 6h4zM20 8l-2 6h4z',
  factory: 'M3 20V10l5 3V10l5 3V10l5 3V4h3v16zM7 17h2M12 17h2',
  bank: 'M3 9l9-5 9 5M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18',
  budget: 'M5 4h14v16H5zM8 8h8M8 12h3M13 12h3M8 16h3M13 16h3',
  worker: 'M6 12a6 6 0 0112 0M4 12h16M12 6V4M9 16a3 3 0 006 0',
  tools: 'M14 7l3-3 3 3-3 3zM15.5 8.5L5 19l-1-1L14.5 7.5M4 5l4 4M6 3l4 4-2 2-4-4z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M12 14h2M16 14h.01M8 17h2M12 17h2',
  alert: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  chart: 'M4 4v16h16M7 15c3-1 4-8 7-8s3 6 6 6',
  trophy: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1.5 4.5 3 4.5M17 6h3c0 3-1.5 4.5-3 4.5M12 14v3M8 20h8M9 17h6',
  cards: 'M7 4h10v14H7zM4 7l3-1M20 7l-3-1M10 9h4M10 12h4',
  close: 'M6 6l12 12M18 6L6 18',
};

export function Icon({ name, size = 22, stroke = 2.1, className }: { name: IconName; size?: number; stroke?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={P[name]} />
    </svg>
  );
}
