import { Link } from 'react-router-dom';
import { Anchor, Building2, KeyRound, Wrench } from 'lucide-react';
import { APP_ROUTES } from '@/lib/config/routes';
import { LISTING_OFFERS, OFFER_COPY, type ListingOffer } from '@/lib/listing/listingOffers';
import { useWizardText } from '../wizardText';
import { ChoiceButton, StepNav } from './StepNav';

interface ListingTypeStepProps {
  value: ListingOffer | undefined;
  onChange: (offer: ListingOffer) => void;
  onNext: () => void;
}

const ICONS: Record<ListingOffer, typeof Building2> = { rent: KeyRound, sale: Building2, experience: Anchor, service: Wrench };

export function ListingTypeStep({ value, onChange, onNext }: ListingTypeStepProps) {
  const { t, pick } = useWizardText();
  const other = [
    { to: APP_ROUTES.DEVELOPER_PORTAL_APPLY, label: t('Застройщик с новым проектом', 'Developer with a new project', 'ผู้พัฒนาโครงการใหม่') },
    { to: APP_ROUTES.BECOME_PARTNER, label: t('Зарегистрировать компанию как партнёра', 'Register a company as a partner', 'ลงทะเบียนบริษัทเป็นพาร์ทเนอร์') },
    { to: APP_ROUTES.SELL, label: t('Продать личную вещь', 'Sell a personal item', 'ขายของใช้ส่วนตัว') },
  ];

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">{t('Выберите, что вы хотите разместить.', 'Choose what you would like to list.', 'เลือกสิ่งที่ต้องการลงประกาศ')}</p>

      <div className="grid gap-3">
        {LISTING_OFFERS.map(offer => {
          const Icon = ICONS[offer];
          return (
            <ChoiceButton
              key={offer}
              selected={value === offer}
              onSelect={() => onChange(offer)}
              title={pick(OFFER_COPY[offer].title)}
              text={pick(OFFER_COPY[offer].text)}
              icon={<Icon className="size-5" aria-hidden="true" />}
            />
          );
        })}
      </div>

      <StepNav onNext={onNext} disabled={!value} />

      <nav aria-label={t('Другие способы сотрудничества', 'Other ways to work with us', 'ช่องทางความร่วมมืออื่น ๆ')} className="border-t border-border pt-4">
        <h2 className="text-sm font-medium text-muted-foreground">{t('Другие способы сотрудничества', 'Other ways to work with us', 'ช่องทางความร่วมมืออื่น ๆ')}</h2>
        <ul className="mt-2">
          {other.map(item => (
            <li key={item.to}>
              <Link to={item.to} className="flex min-h-11 items-center text-sm text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
