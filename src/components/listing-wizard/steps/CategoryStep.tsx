import { useMemo } from 'react';
import { useSharedList } from '@/hooks/useSharedList';
import { useListingCategories } from '@/hooks/useListingCategories';
import { listToken } from '@/lib/taxonomies/sharedList';
import {
  EXPERIENCE_SUBTYPE_LIST, RENTAL_TERMS, RENTAL_TERM_COPY, isCategoryComplete, type ListingApplicationDraft,
} from '@/lib/listing/listingOffers';
import { useWizardText } from '../wizardText';
import { ChoiceButton, StepNav } from './StepNav';
import { ListState, OptionSelect, type FieldOption } from './fields';

interface StepProps {
  draft: ListingApplicationDraft;
  onChange: (updates: Partial<ListingApplicationDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

/** The shared list sometimes holds two spellings of one entry; the form offers each name once. */
const uniqueByName = (options: readonly FieldOption[]): FieldOption[] => {
  const seen = new Set<string>();
  return options.filter(option => {
    const token = listToken(option.labelEn);
    if (seen.has(token)) return false;
    seen.add(token);
    return true;
  });
};

function ChoiceGrid({ legend, options, value, onSelect }: { legend: string; options: readonly FieldOption[]; value: string | undefined; onSelect: (key: string) => void }) {
  const { label } = useWizardText();
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map(option => <ChoiceButton key={option.key} selected={value === option.key} onSelect={() => onSelect(option.key)} title={label(option)} />)}
      </div>
    </fieldset>
  );
}

function PropertyCategory({ draft, onChange }: Pick<StepProps, 'draft' | 'onChange'>) {
  const { t, pick } = useWizardText();
  const types = useSharedList('property_type');
  const ownership = useSharedList('ownership_form');
  const terms: FieldOption[] = RENTAL_TERMS.map(term => ({ key: term, labelEn: RENTAL_TERM_COPY[term].en, labelRu: RENTAL_TERM_COPY[term].ru, labelTh: RENTAL_TERM_COPY[term].th }));
  return (
    <>
      <ListState isLoading={types.isLoading} isError={types.isError} isEmpty={types.options.length === 0} />
      {types.options.length > 0 && (
        <ChoiceGrid legend={t('Тип недвижимости', 'Property type', 'ประเภทอสังหาริมทรัพย์')} options={types.options} value={draft.category_key} onSelect={key => onChange({ category_key: key })} />
      )}
      {draft.offer === 'rent' && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">{t('Срок аренды', 'Rental term', 'ระยะเวลาเช่า')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {terms.map(term => <ChoiceButton key={term.key} selected={draft.subcategory_key === term.key} onSelect={() => onChange({ subcategory_key: term.key, price_unit: undefined })} title={pick(RENTAL_TERM_COPY[term.key as keyof typeof RENTAL_TERM_COPY])} />)}
          </div>
        </fieldset>
      )}
      {draft.offer === 'sale' && ownership.options.length > 0 && (
        <OptionSelect
          id="listing-ownership" label={t('Форма собственности', 'Ownership form', 'รูปแบบกรรมสิทธิ์')} placeholder={t('Не выбрано', 'Not selected', 'ยังไม่เลือก')}
          value={draft.subcategory_key} options={ownership.options} onChange={key => onChange({ subcategory_key: key })}
        />
      )}
    </>
  );
}

function ExperienceCategory({ draft, onChange }: Pick<StepProps, 'draft' | 'onChange'>) {
  const { t } = useWizardText();
  const { tree, isLoading, isError, refetch } = useListingCategories();
  const subtypeList = draft.category_key ? EXPERIENCE_SUBTYPE_LIST[draft.category_key] : undefined;
  const subtypes = useSharedList(subtypeList ?? 'none');
  const subtypeOptions = useMemo(() => (subtypeList ? uniqueByName(subtypes.options) : []), [subtypeList, subtypes.options]);
  return (
    <>
      <ListState isLoading={isLoading} isError={isError} isEmpty={tree.experiences.length === 0} onRetry={() => void refetch()} />
      {tree.experiences.length > 0 && (
        <ChoiceGrid legend={t('Категория', 'Category', 'หมวดหมู่')} options={tree.experiences} value={draft.category_key} onSelect={key => onChange({ category_key: key, subcategory_key: undefined, departure_point: undefined })} />
      )}
      {subtypeOptions.length > 0 && (
        <OptionSelect
          id="listing-subtype" label={t('Вид', 'Type', 'ประเภท')} placeholder={t('Не выбрано', 'Not selected', 'ยังไม่เลือก')}
          value={draft.subcategory_key} options={subtypeOptions} onChange={key => onChange({ subcategory_key: key })}
        />
      )}
    </>
  );
}

function ServiceCategory({ draft, onChange }: Pick<StepProps, 'draft' | 'onChange'>) {
  const { t } = useWizardText();
  const { tree, isLoading, isError, refetch } = useListingCategories();
  const group = tree.serviceGroups.find(item => item.key === draft.group_key);
  return (
    <>
      <ListState isLoading={isLoading} isError={isError} isEmpty={tree.serviceGroups.length === 0} onRetry={() => void refetch()} />
      {tree.serviceGroups.length > 0 && (
        <OptionSelect
          id="listing-group" label={t('Раздел услуг', 'Service group', 'กลุ่มบริการ')} placeholder={t('Выберите раздел', 'Choose a group', 'เลือกกลุ่ม')}
          value={draft.group_key} options={tree.serviceGroups}
          onChange={key => {
            const next = tree.serviceGroups.find(item => item.key === key);
            onChange({ group_key: key, category_key: next?.categories.length === 1 ? next.categories[0].key : undefined });
          }}
        />
      )}
      {group && (
        <ChoiceGrid legend={t('Категория', 'Category', 'หมวดหมู่')} options={group.categories} value={draft.category_key} onSelect={key => onChange({ category_key: key })} />
      )}
    </>
  );
}

export function CategoryStep({ draft, onChange, onNext, onBack }: StepProps) {
  const { t } = useWizardText();
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">{t('Категория определяет, в каком каталоге появится объявление.', 'The category decides which catalogue the listing appears in.', 'หมวดหมู่กำหนดว่าประกาศจะแสดงในแค็ตตาล็อกใด')}</p>
      {(draft.offer === 'rent' || draft.offer === 'sale') && <PropertyCategory draft={draft} onChange={onChange} />}
      {draft.offer === 'experience' && <ExperienceCategory draft={draft} onChange={onChange} />}
      {draft.offer === 'service' && <ServiceCategory draft={draft} onChange={onChange} />}
      <StepNav onBack={onBack} onNext={onNext} disabled={!isCategoryComplete(draft)} />
    </div>
  );
}
