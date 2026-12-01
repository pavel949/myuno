import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDistricts } from '@/hooks/useDistricts';
import { useSharedList } from '@/hooks/useSharedList';
import { DEPARTURE_CATEGORIES, type ListingApplicationDraft } from '@/lib/listing/listingOffers';
import { useWizardText } from '../wizardText';
import { StepNav } from './StepNav';
import { ListState, NumberField, OptionSelect } from './fields';

interface DetailsStepProps {
  draft: ListingApplicationDraft;
  onChange: (updates: Partial<ListingApplicationDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

function DeparturePoint({ draft, onChange }: Pick<DetailsStepProps, 'draft' | 'onChange'>) {
  const { t } = useWizardText();
  const marinas = useSharedList('marina');
  if (marinas.options.length === 0) return null;
  return (
    <OptionSelect
      id="listing-departure" label={t('Место отправления', 'Departure point', 'จุดออกเดินทาง')} placeholder={t('Не выбрано', 'Not selected', 'ยังไม่เลือก')}
      value={draft.departure_point} options={marinas.options} onChange={key => onChange({ departure_point: key })}
    />
  );
}

export function DetailsStep({ draft, onChange, onNext, onBack }: DetailsStepProps) {
  const { t, label } = useWizardText();
  const { districts, isLoading, isError } = useDistricts();
  const offer = draft.offer;
  const isProperty = offer === 'rent' || offer === 'sale';
  const served = draft.districts_served ?? [];
  const toggleServed = (key: string, checked: boolean) =>
    onChange({ districts_served: checked ? [...served.filter(item => item !== key), key] : served.filter(item => item !== key) });

  return (
    <div className="space-y-6">
      {isProperty && (
        <div className="grid grid-cols-3 gap-3">
          <NumberField id="listing-bedrooms" label={t('Спален', 'Bedrooms', 'ห้องนอน')} value={draft.bedrooms} onChange={value => onChange({ bedrooms: value })} />
          <NumberField id="listing-bathrooms" label={t('Ванных', 'Bathrooms', 'ห้องน้ำ')} value={draft.bathrooms} onChange={value => onChange({ bathrooms: value })} />
          {offer === 'rent'
            ? <NumberField id="listing-guests" label={t('Гостей', 'Guests', 'ผู้เข้าพัก')} min={1} value={draft.max_guests} onChange={value => onChange({ max_guests: value })} />
            : <NumberField id="listing-area" label={t('Площадь, м²', 'Area, m²', 'พื้นที่ ตร.ม.')} min={1} value={draft.area_sqm} onChange={value => onChange({ area_sqm: value })} />}
        </div>
      )}

      {offer === 'experience' && (
        <div className="grid grid-cols-2 gap-3">
          <NumberField id="listing-duration" label={t('Длительность, мин', 'Duration, min', 'ระยะเวลา (นาที)')} min={15} step={15} value={draft.duration_minutes} onChange={value => onChange({ duration_minutes: value })} />
          <NumberField id="listing-group-size" label={t('Группа, до человек', 'Group size, up to', 'จำนวนคนสูงสุด')} min={1} value={draft.group_size} onChange={value => onChange({ group_size: value })} />
        </div>
      )}

      {offer === 'service' && (
        <NumberField id="listing-duration" label={t('Длительность, мин (если применимо)', 'Duration, min (if applicable)', 'ระยะเวลา (นาที) หากมี')} min={15} step={15} value={draft.duration_minutes} onChange={value => onChange({ duration_minutes: value })} />
      )}

      <ListState isLoading={isLoading} isError={isError} isEmpty={false} />

      {offer !== 'service' && districts.length > 0 && (
        <OptionSelect
          id="listing-district"
          label={offer === 'experience' ? t('Район встречи', 'Meeting district', 'พื้นที่นัดพบ') : t('Район', 'District', 'พื้นที่')}
          placeholder={t('Выберите район', 'Choose a district', 'เลือกพื้นที่')}
          value={draft.district} options={districts} onChange={key => onChange({ district: key })}
        />
      )}

      {offer === 'experience' && DEPARTURE_CATEGORIES.includes(draft.category_key ?? '') && <DeparturePoint draft={draft} onChange={onChange} />}

      {offer === 'service' && districts.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">{t('Районы, где вы работаете', 'Districts you serve', 'พื้นที่ให้บริการ')}</legend>
          <div className="grid grid-cols-2 gap-x-3">
            {districts.map(district => (
              <label key={district.key} className="flex min-h-11 items-center gap-2 text-sm">
                <Checkbox checked={served.includes(district.key)} onCheckedChange={checked => toggleServed(district.key, checked === true)} />
                <span>{label(district)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {isProperty && (
        <div className="space-y-2">
          <Label htmlFor="listing-address">{t('Адрес', 'Address', 'ที่อยู่')}</Label>
          <Input id="listing-address" className="min-h-11" value={draft.address ?? ''} onChange={event => onChange({ address: event.target.value })} placeholder={t('Улица, дом', 'Street, building', 'ถนน อาคาร')} />
        </div>
      )}

      <StepNav onBack={onBack} onNext={onNext} />
    </div>
  );
}
