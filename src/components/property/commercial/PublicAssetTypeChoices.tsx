import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PublicAssetTypeChoices({ items, value, isRu, onChange }: {
  items: readonly { id: string; icon?: ReactNode; labelRu: string; labelEn: string }[];
  value: string; isRu: boolean; onChange: (value: string) => void;
}) {
  return items.map(item => <button key={item.id} type="button" onClick={() => onChange(item.id)} aria-pressed={value === item.id}
    className={cn('shrink-0 min-h-11 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors',
      value === item.id ? 'bg-foreground text-background border-foreground' : 'bg-background text-muted-foreground border-border hover:text-foreground')}>
    <span className="mr-1">{item.icon}</span>{isRu ? item.labelRu : item.labelEn}
  </button>);
}
