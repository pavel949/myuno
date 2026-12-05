import { ArrowRight, type LucideIcon } from 'lucide-react';
import { tokenColor } from '@/lib/utils/hslAlpha';

interface Choice {
  icon: LucideIcon;
  labelEn: string;
  labelRu: string;
  descEn: string;
  descRu: string;
  path: string;
  color: string;
}

/** Shared markup only: each landing still owns its copy, destinations and intent. */
export function LandingServiceChoices({ items, isRu, onNavigate }: {
  items: readonly Choice[];
  isRu: boolean;
  onNavigate: (path: string) => void;
}) {
  return items.map((item, index) => {
    const Icon = item.icon;
    return (
      <button key={index} onClick={() => onNavigate(item.path)} className="w-full flex items-center gap-4 p-4 rounded-none border border-border bg-card text-left transition-all hover:[box-shadow:var(--shadow-elevation-2)]">
        <div className="w-11 h-11 rounded-none flex items-center justify-center shrink-0" style={{ background: tokenColor(item.color, 0.15) }}>
          <Icon className="w-5 h-5" style={{ color: tokenColor(item.color) }} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm text-foreground">{isRu ? item.labelRu : item.labelEn}</h3>
          <p className="text-xs text-muted-foreground">{isRu ? item.descRu : item.descEn}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </button>
    );
  });
}

interface Stat { numRu: string; numEn: string; labelRu: string; labelEn: string }

export function LandingStatsRow({ items, isRu }: { items: readonly Stat[]; isRu: boolean }) {
  return items.map((item, index) => (
    <div key={index} className="text-center">
      <p className="text-base font-bold font-display text-foreground tabular-nums">{isRu ? item.numRu : item.numEn}</p>
      <p className="text-[length:var(--home-ui-caption-tiny)] text-muted-foreground mt-1 leading-tight">{isRu ? item.labelRu : item.labelEn}</p>
    </div>
  ));
}
