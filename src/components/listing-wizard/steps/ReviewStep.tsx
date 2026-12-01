import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useDistricts } from '@/hooks/useDistricts';
import { useListingCategories } from '@/hooks/useListingCategories';
import { useSharedList } from '@/hooks/useSharedList';
import { getCurrencySymbol } from '@/lib/config/currencies';
import {
  EXPERIENCE_SUBTYPE_LIST, OFFER_COPY, PRICE_UNIT_COPY, RENTAL_TERM_COPY, effectivePriceUnit, type ListingApplicationDraft, type RentalTerm,
} from '@/lib/listing/listingOffers';
import { useWizardText } from '../wizardText';

interface ReviewStepProps {
  draft: ListingApplicationDraft;
  onEdit: (step: number) => void;
  onSubmit: () => void;
  onBack: () => void;
  isLoading: boolean;
}

export const draftTitle = (draft: ListingApplicationDraft): string =>
  draft[`title_${draft.source_lang ?? 'en'}` as 'title_en'] || draft.title_ru || draft.title_en || draft.title_th || '';

export function ReviewStep({ draft, onEdit, onSubmit, onBack, isLoading }: ReviewStepProps) {
  const { t, pick, label } = useWizardText();
  const { user } = useAuth();
  const { districts } = useDistricts();
  const { tree } = useListingCategories();
  const isProperty = draft.offer === 'rent' || draft.offer === 'sale';
  const propertyTypes = useSharedList(isProperty ? 'property_type' : 'none');
  const subtypes = useSharedList(draft.offer === 'sale' ? 'ownership_form' : draft.offer === 'experience' && draft.category_key ? EXPERIENCE_SUBTYPE_LIST[draft.category_key] ?? 'none' : 'none');

  const nameOf = (key: string | undefined, options: readonly { key: string; labelEn: string; labelRu: string; labelTh?: string }[]) => {
    const hit = options.find(option => option.key === key);
    return hit ? label(hit) : key ?? '';
  };
  const group = tree.serviceGroups.find(item => item.key === draft.group_key);
  const category = isProperty ? nameOf(draft.category_key, propertyTypes.options)
    : draft.offer === 'experience' ? nameOf(draft.category_key, tree.experiences)
    : [group ? label(group) : '', nameOf(draft.category_key, group?.categories ?? [])].filter(Boolean).join(' · ');
  const subcategory = draft.offer === 'rent'
    ? (draft.subcategory_key && draft.subcategory_key in RENTAL_TERM_COPY ? pick(RENTAL_TERM_COPY[draft.subcategory_key as RentalTerm]) : '')
    : nameOf(draft.subcategory_key, subtypes.options);
  const place = draft.offer === 'service'
    ? (draft.districts_served ?? []).map(key => nameOf(key, districts)).join(', ')
    : [nameOf(draft.district, districts), draft.address].filter(Boolean).join(', ');
  const unit = effectivePriceUnit(draft);
  const price = unit === 'request' ? pick(PRICE_UNIT_COPY.request)
    : draft.price ? `${getCurrencySymbol(draft.currency || 'THB')}${draft.price.toLocaleString()}${unit ? ` ${pick(PRICE_UNIT_COPY[unit])}` : ''}` : '';
  const title = draftTitle(draft);
  const dash = '—';

  const rows: [string, string, number][] = [
    [t('Что размещаете', 'What you are listing', 'สิ่งที่ลงประกาศ'), draft.offer ? pick(OFFER_COPY[draft.offer].title) : dash, 0],
    [t('Категория', 'Category', 'หมวดหมู่'), [category, subcategory].filter(Boolean).join(' · ') || dash, 1],
    [t('Название', 'Title', 'ชื่อประกาศ'), title || dash, 2],
    [t('Место', 'Location', 'สถานที่'), place || dash, 3],
    [t('Фотографии', 'Photos', 'รูปภาพ'), String(draft.images?.length ?? 0), 4],
    [t('Цена', 'Price', 'ราคา'), price || dash, 5],
    [t('Контакт', 'Contact', 'ติดต่อ'), draft.applicant_email || dash, 6],
  ];

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">{t('Проверьте сведения перед отправкой.', 'Check the details before sending.', 'ตรวจสอบข้อมูลก่อนส่ง')}</p>

      {draft.cover_image && (
        <img src={draft.cover_image} alt={title || t('Обложка объявления', 'Listing cover', 'ภาพปกประกาศ')} className="aspect-video w-full border border-border object-cover" />
      )}

      <dl className="border border-border bg-card px-4">
        {rows.map(([name, value, step]) => (
          <div key={name} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
            <div className="min-w-0">
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="break-words font-medium text-foreground">{value}</dd>
            </div>
            <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" onClick={() => onEdit(step)} aria-label={`${t('Изменить', 'Edit', 'แก้ไข')}: ${name}`}>
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ))}
      </dl>

      {!user && (
        <p className="border border-warning/30 bg-warning/10 p-4 text-sm">
          {t('Чтобы отправить заявку, войдите в аккаунт или зарегистрируйтесь. Введённые сведения сохранятся.', 'To send the application, sign in or create an account. Your answers will be kept.', 'กรุณาเข้าสู่ระบบหรือสมัครสมาชิกเพื่อส่งคำขอ ข้อมูลที่กรอกจะถูกเก็บไว้')}
        </p>
      )}

      <div className="space-y-2 border border-border bg-muted/40 p-4">
        <h2 className="font-medium">{t('Что будет дальше', 'What happens next', 'ขั้นตอนถัดไป')}</h2>
        <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
          <li>{t('Сотрудники myUNO проверят заявку.', 'The myUNO team reviews the application.', 'ทีมงาน myUNO ตรวจสอบคำขอ')}</li>
          <li>{t('При необходимости с вами свяжутся для уточнений.', 'We contact you if details need clarifying.', 'เราจะติดต่อหากต้องการข้อมูลเพิ่มเติม')}</li>
          <li>{t('Объявление публикуется после одобрения.', 'The listing is published after approval.', 'ประกาศจะเผยแพร่หลังได้รับอนุมัติ')}</li>
        </ol>
      </div>

      <div className="flex gap-3">
        <Button type="button" variant="outline" onClick={onBack} className="min-h-11 flex-1">{t('Назад', 'Back', 'ย้อนกลับ')}</Button>
        <Button type="button" onClick={onSubmit} className="min-h-11 flex-1" disabled={isLoading || !draft.offer}>
          {isLoading ? t('Отправляем…', 'Sending…', 'กำลังส่ง…') : t('Отправить заявку', 'Send application', 'ส่งคำขอ')}
        </Button>
      </div>
    </div>
  );
}
