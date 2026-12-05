import { cn } from '@/lib/utils';

type Intent = 'sale' | 'rent';

/** Presentation only; each catalogue owns its URL and query contract. */
export function PublicAssetIntentToggle({ intent, isRu, onChange }: {
  intent: Intent;
  isRu: boolean;
  onChange: (intent: Intent) => void;
}) {
  return (
    <div className="inline-flex p-1 rounded-full bg-muted" role="group" aria-label={isRu ? 'Тип предложения' : 'Offer type'}>
      {(['sale', 'rent'] as const).map(value => (
        <button key={value} type="button" onClick={() => onChange(value)} aria-pressed={intent === value}
          className={cn('px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
            intent === value ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
          {value === 'sale' ? (isRu ? 'Продажа' : 'Sale') : isRu ? 'Аренда' : 'Rent'}
        </button>
      ))}
    </div>
  );
}
