import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PRICE_UNIT_COPY, effectivePriceUnit, priceUnitsFor, type ListingApplicationDraft, type PriceUnit } from '@/lib/listing/listingOffers';
import { useWizardText } from '../wizardText';
import { StepNav } from './StepNav';
import { ChoiceButton } from './StepNav';

interface PricingStepProps {
  draft: ListingApplicationDraft;
  onChange: (updates: Partial<ListingApplicationDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

const CURRENCIES = [
  { value: 'THB', label: '฿ THB' },
  { value: 'USD', label: '$ USD' },
  { value: 'EUR', label: '€ EUR' },
  { value: 'RUB', label: '₽ RUB' },
];

export function PricingStep({ draft, onChange, onNext, onBack }: PricingStepProps) {
  const { t, pick } = useWizardText();
  const units = priceUnitsFor(draft.offer, draft.subcategory_key);
  const unit = effectivePriceUnit(draft);
  const onRequest = unit === 'request';

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">{t('Укажите цену. Сотрудники myUNO уточнят её при проверке заявки.', 'Enter your price. The myUNO team will confirm it when reviewing the application.', 'ระบุราคา ทีมงาน myUNO จะยืนยันเมื่อพิจารณาคำขอ')}</p>

      {units.length > 1 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">{t('Как считается цена', 'How the price is set', 'วิธีคิดราคา')}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {units.map((item: PriceUnit) => <ChoiceButton key={item} selected={unit === item} onSelect={() => onChange({ price_unit: item })} title={pick(PRICE_UNIT_COPY[item])} />)}
          </div>
        </fieldset>
      )}

      {!onRequest && (
        <div className="space-y-2">
          <Label htmlFor="listing-price">{t('Цена', 'Price', 'ราคา')}{unit ? `, ${pick(PRICE_UNIT_COPY[unit])}` : ''}</Label>
          <div className="flex gap-2">
            <Input
              id="listing-price" type="number" inputMode="decimal" min={0} className="min-h-11 flex-1" placeholder="0"
              value={draft.price ?? ''}
              onChange={event => {
                const parsed = Number(event.target.value);
                onChange({ price: event.target.value !== '' && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined });
              }}
            />
            <Select value={draft.currency || 'THB'} onValueChange={value => onChange({ currency: value })}>
              <SelectTrigger className="min-h-11 w-28" aria-label={t('Валюта', 'Currency', 'สกุลเงิน')}><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map(currency => <SelectItem key={currency.value} value={currency.value}>{currency.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {onRequest && <p className="border border-border bg-muted/40 p-3 text-sm text-muted-foreground">{t('Цена будет показана как «по запросу».', 'The price will be shown as "on request".', 'ราคาจะแสดงเป็น “สอบถามราคา”')}</p>}

      <StepNav onBack={onBack} onNext={onNext} />
    </div>
  );
}
