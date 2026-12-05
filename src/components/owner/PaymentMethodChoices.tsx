import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Manual-entry UI only. Callers own defaults, validation and financial writes. */
export function PaymentMethodChoices({ items, value, isRu, onChange }: {
  items: readonly { value: string; icon: LucideIcon; labelRu: string; labelEn: string }[];
  value: string; isRu: boolean; onChange: (value: string) => void;
}) {
  return items.map(method => {
    const Icon = method.icon; const selected = value === method.value;
    return <Button key={method.value} type="button" variant={selected ? 'default' : 'outline'} size="sm"
      className={cn('flex-1 h-10 gap-1.5', selected && 'ring-2 ring-primary ring-offset-2')}
      onClick={() => onChange(method.value)}>
      <Icon className="h-4 w-4" /><span className="text-xs">{isRu ? method.labelRu : method.labelEn}</span>
    </Button>;
  });
}
