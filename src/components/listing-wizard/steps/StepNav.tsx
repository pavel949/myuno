import { Button } from '@/components/ui/button';
import { useWizardText } from '../wizardText';

export function StepNav({ onBack, onNext, disabled }: { onBack?: () => void; onNext: () => void; disabled?: boolean }) {
  const { t } = useWizardText();
  return (
    <div className="flex gap-3">
      {onBack && <Button type="button" variant="outline" onClick={onBack} className="min-h-11 flex-1">{t('Назад', 'Back', 'ย้อนกลับ')}</Button>}
      <Button type="button" onClick={onNext} className="min-h-11 flex-1" disabled={disabled}>{t('Продолжить', 'Continue', 'ดำเนินการต่อ')}</Button>
    </div>
  );
}

/** One selectable row or tile; a real button so it works from the keyboard. */
export function ChoiceButton({ selected, onSelect, title, text, icon }: { selected: boolean; onSelect: () => void; title: string; text?: string; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex min-h-11 w-full items-center gap-3 border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/50'}`}
    >
      {icon && <span className={`flex size-11 shrink-0 items-center justify-center ${selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>{icon}</span>}
      <span className="min-w-0">
        <span className="block font-medium text-foreground">{title}</span>
        {text && <span className="block text-sm text-muted-foreground">{text}</span>}
      </span>
    </button>
  );
}
