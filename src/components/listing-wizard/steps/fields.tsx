import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useWizardText } from '../wizardText';

export interface FieldOption { key: string; labelEn: string; labelRu: string; labelTh?: string }

export function OptionSelect({ id, label, value, options, onChange, placeholder }: {
  id: string; label: string; value: string | undefined; options: readonly FieldOption[]; onChange: (key: string) => void; placeholder: string;
}) {
  const { label: optionLabel } = useWizardText();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value ?? ''} onValueChange={onChange}>
        <SelectTrigger id={id} className="min-h-11"><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>
          {options.map(option => <SelectItem key={option.key} value={option.key}>{optionLabel(option)}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export function NumberField({ id, label, value, onChange, min = 0, step, placeholder }: {
  id: string; label: string; value: number | undefined; onChange: (value: number | undefined) => void; min?: number; step?: number; placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id} type="number" inputMode="decimal" min={min} step={step} placeholder={placeholder} className="min-h-11"
        value={value ?? ''}
        onChange={event => {
          const parsed = Number(event.target.value);
          onChange(event.target.value !== '' && Number.isFinite(parsed) && parsed >= min ? parsed : undefined);
        }}
      />
    </div>
  );
}

/** Loading and failure of a shared list, kept apart from a confirmed empty list. */
export function ListState({ isLoading, isError, isEmpty, onRetry }: { isLoading: boolean; isError: boolean; isEmpty: boolean; onRetry?: () => void }) {
  const { t } = useWizardText();
  if (isLoading) return <p role="status" className="text-sm text-muted-foreground">{t('Загружаем список…', 'Loading the list…', 'กำลังโหลดรายการ…')}</p>;
  if (isError) {
    return (
      <div role="alert" className="space-y-2 border border-destructive/30 p-3 text-sm">
        <p>{t('Не удалось загрузить список. Повторите попытку.', 'The list could not be loaded. Please try again.', 'โหลดรายการไม่สำเร็จ กรุณาลองอีกครั้ง')}</p>
        {onRetry && <Button type="button" variant="outline" className="min-h-11" onClick={onRetry}>{t('Повторить', 'Retry', 'ลองอีกครั้ง')}</Button>}
      </div>
    );
  }
  if (isEmpty) return <p role="status" className="text-sm text-muted-foreground">{t('Список пока пуст.', 'The list is empty for now.', 'ยังไม่มีรายการ')}</p>;
  return null;
}
