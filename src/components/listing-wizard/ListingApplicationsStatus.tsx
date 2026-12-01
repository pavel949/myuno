import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { APP_ROUTES } from '@/lib/config/routes';
import { listingApplicationSummary } from '@/lib/listing/listingApplicationPayload';
import { OFFER_COPY, parseOffer } from '@/lib/listing/listingOffers';
import type { LangValues } from '@/lib/i18n/pickLang';
import { useWizardText } from './wizardText';

const STATUS_COPY: Record<string, LangValues> = {
  draft: { ru: 'Черновик', en: 'Draft', th: 'แบบร่าง' },
  pending: { ru: 'Отправлена, ожидает проверки', en: 'Sent, awaiting review', th: 'ส่งแล้ว รอตรวจสอบ' },
  under_review: { ru: 'На проверке', en: 'Under review', th: 'กำลังตรวจสอบ' },
  approved: { ru: 'Одобрена', en: 'Approved', th: 'อนุมัติแล้ว' },
  rejected: { ru: 'Отклонена', en: 'Declined', th: 'ไม่อนุมัติ' },
  revision_requested: { ru: 'Нужны уточнения', en: 'Changes requested', th: 'ขอข้อมูลเพิ่มเติม' },
};
const LEGACY_TYPE_COPY: Record<string, LangValues> = {
  property: { ru: 'Недвижимость', en: 'Property', th: 'อสังหาริมทรัพย์' },
  service: { ru: 'Услуга', en: 'Service', th: 'บริการ' },
  product: { ru: 'Товар', en: 'Product', th: 'สินค้า' },
};

/** The signed-in person's listing applications with their status; the existing "own rows" rule decides what is readable. */
export function ListingApplicationsStatus() {
  const { user } = useAuth();
  const { t, pick, language } = useWizardText();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-listing-applications', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from('listing_applications')
        .select('id, listing_type, status, draft_data, rejection_reason, created_at, submitted_at')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return rows ?? [];
    },
  });
  const date = (iso: string) => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }).format(new Date(iso));

  return (
    <section aria-labelledby="my-listing-applications" className="mb-8 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="my-listing-applications" className="font-display text-xl">{t('Заявки на размещение объявлений', 'Listing applications', 'คำขอลงประกาศ')}</h2>
        <Button asChild variant="outline" className="min-h-11"><Link to={APP_ROUTES.LIST_WITH_US}>{t('Разместить объявление', 'Post a listing', 'ลงประกาศ')}</Link></Button>
      </div>
      {isLoading ? <p role="status" className="text-sm text-muted-foreground">{t('Загружаем заявки…', 'Loading applications…', 'กำลังโหลดคำขอ…')}</p>
        : isError ? (
          <div role="alert" className="space-y-2 border border-destructive/30 p-3 text-sm">
            <p>{t('Не удалось загрузить заявки.', 'Applications could not be loaded.', 'โหลดคำขอไม่สำเร็จ')}</p>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => void refetch()}>{t('Повторить', 'Retry', 'ลองอีกครั้ง')}</Button>
          </div>
        )
        : !data || data.length === 0 ? <p className="border border-border bg-card p-4 text-sm text-muted-foreground">{t('Заявок на размещение пока нет.', 'No listing applications yet.', 'ยังไม่มีคำขอลงประกาศ')}</p>
        : (
          <ul className="space-y-3">
            {data.map(row => {
              const answers = listingApplicationSummary(row.draft_data);
              const offer = parseOffer(answers.offer);
              const kind = offer ? pick(OFFER_COPY[offer].title) : LEGACY_TYPE_COPY[row.listing_type] ? pick(LEGACY_TYPE_COPY[row.listing_type]) : row.listing_type;
              const status = STATUS_COPY[row.status] ? pick(STATUS_COPY[row.status]) : row.status;
              return (
                <li key={row.id} className="space-y-2 border border-border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words font-medium text-foreground">{answers.title || t('Без названия', 'Untitled', 'ไม่มีชื่อ')}</p>
                      <p className="text-sm text-muted-foreground">{kind} · {date(row.submitted_at ?? row.created_at)}</p>
                    </div>
                    <span className="border border-border px-2 py-1 text-sm text-foreground">{status}</span>
                  </div>
                  {row.rejection_reason && (row.status === 'rejected' || row.status === 'revision_requested') && (
                    <p className="border border-destructive/30 bg-destructive/5 p-3 text-sm">
                      <span className="font-medium">{t('Комментарий сотрудника', 'Reviewer comment', 'ความเห็นจากผู้ตรวจสอบ')}: </span>{row.rejection_reason}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
    </section>
  );
}
