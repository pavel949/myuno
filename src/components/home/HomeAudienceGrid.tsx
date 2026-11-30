import { ArrowRight, BriefcaseBusiness, Building2, Home, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang, type LangValues } from '@/lib/i18n/pickLang';
import { APP_ROUTES as R, partnerOfferHref } from '@/lib/config/routes';

type AudienceCard = {
  icon: typeof Home;
  href: string;
  title: LangValues;
  description: LangValues;
  action: LangValues;
};

const audiences: AudienceCard[] = [
  {
    icon: Building2,
    href: R.OWNER_ONBOARDING,
    title: { ru: 'У меня есть недвижимость', en: 'I own property', th: 'มีอสังหาริมทรัพย์' },
    description: { ru: 'Виллы, квартиры и дома для аренды.', en: 'Villas, condos and homes for rent.', th: 'วิลล่า คอนโด และบ้านให้เช่า' },
    action: { ru: 'Разместить жильё', en: 'List a property', th: 'ลงประกาศที่พัก' },
  },
  {
    icon: Sparkles,
    href: partnerOfferHref('services'),
    title: { ru: 'Предлагаю услуги', en: 'I provide local services', th: 'ให้บริการท้องถิ่น' },
    description: { ru: 'Заявки от гостей и собственников.', en: 'Requests from guests and owners.', th: 'คำขอจากแขกและเจ้าของ' },
    action: { ru: 'Предложить услугу', en: 'Offer a service', th: 'เสนอบริการ' },
  },
  {
    icon: Sparkles,
    href: partnerOfferHref('experiences'),
    title: { ru: 'Провожу экскурсии и мероприятия', en: 'I organise experiences', th: 'จัดกิจกรรมและทัวร์' },
    description: { ru: 'Туры, мастер-классы и события.', en: 'Tours, workshops and events.', th: 'ทัวร์ เวิร์กช็อป และกิจกรรม' },
    action: { ru: 'Предложить впечатление', en: 'Offer an experience', th: 'เสนอกิจกรรม' },
  },
  {
    icon: BriefcaseBusiness,
    href: R.FOR_MANAGEMENT_COMPANIES,
    title: { ru: 'Управляю портфелем', en: 'I manage a portfolio', th: 'บริหารพอร์ตอสังหาริมทรัพย์' },
    description: { ru: 'Брони, команда, финансы и отчёты.', en: 'Bookings, teams, finances and reports.', th: 'การจอง ทีม การเงิน และรายงาน' },
    action: { ru: 'Посмотреть платформу', en: 'View the platform', th: 'ดูแพลตฟอร์ม' },
  },
  {
    icon: Building2,
    href: R.FOR_REAL_ESTATE_DEVELOPERS,
    title: { ru: 'Я застройщик', en: 'I am a developer', th: 'เป็นผู้พัฒนาโครงการ' },
    description: { ru: 'Проекты и обращения покупателей.', en: 'Projects and buyer enquiries.', th: 'โครงการและคำถามจากผู้ซื้อ' },
    action: { ru: 'Для застройщиков', en: 'For developers', th: 'สำหรับผู้พัฒนา' },
  },

];

const trustSignals: LangValues[] = [
  { ru: 'Локальная команда на Пхукете', en: 'Local Phuket team', th: 'ทีมท้องถิ่นในภูเก็ต' },
  { ru: 'Поддержка на русском, английском и тайском', en: 'Support in English, Russian, and Thai', th: 'รองรับภาษาอังกฤษ รัสเซีย และไทย' },
  { ru: 'Прозрачные условия и отчёты', en: 'Transparent terms and reporting', th: 'เงื่อนไขและรายงานที่โปร่งใส' },
  { ru: 'Помощь человека, когда она нужна', en: 'Human help when you need it', th: 'มีทีมงานช่วยเหลือเมื่อคุณต้องการ' },
];

export function HomeAudienceGrid() {
  const { language } = useLanguage();
  const t = (value: LangValues) => pickLang(language, value);

  return (
    <section className="home-audience home-container" aria-label={t({ ru: 'Решения для собственников и партнёров', en: 'Solutions for owners and partners', th: 'บริการสำหรับเจ้าของและพาร์ทเนอร์' })}>
      <div className="home-audience-grid">
        {audiences.map(({ icon: Icon, href, title, description, action }) => (
          <Link key={href} to={href} className="home-audience-card">
            <Icon className="home-audience-icon" size={28} aria-hidden="true" />
            <h3>{t(title)}</h3>
            <p>{t(description)}</p>
            <span>{t(action)} <ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HomeTrustBar() {
  const { language } = useLanguage();
  return (
    <section className="home-trust home-container" aria-label={pickLang(language, { ru: 'Почему myUNO', en: 'Why myUNO', th: 'ทำไมต้อง myUNO' })}>
      <ul>
        {trustSignals.map((signal) => <li key={pickLang(language, signal)}>{pickLang(language, signal)}</li>)}
      </ul>
    </section>
  );
}
