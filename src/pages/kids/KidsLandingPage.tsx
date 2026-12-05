import { LandingServiceChoices } from '@/components/landings/LandingSections';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { LandingLayout } from '@/components/miniapp/LandingLayout';
import { Baby, GraduationCap, Stethoscope, Compass, Users, Utensils, Shield } from 'lucide-react';

const CATEGORIES = [
  { icon: GraduationCap, labelEn: 'International Schools', labelRu: 'Международные школы', descEn: 'British, American, IB curriculum', descRu: 'Британская, американская, IB программа', path: '/education', color: 'accent-amber' },
  { icon: Baby, labelEn: 'Kindergartens', labelRu: 'Детские сады', descEn: 'Bilingual & Montessori', descRu: 'Двуязычные и Монтессори', path: '/education?type=kindergarten', color: 'accent-purple' },
  { icon: Stethoscope, labelEn: 'Pediatricians', labelRu: 'Педиатры', descEn: 'Multilingual (EN/RU/TH)', descRu: 'Многоязычные (EN/RU/TH)', path: '/medical?specialty=pediatric', color: 'destructive' },
  { icon: Users, labelEn: 'Nannies & Babysitters', labelRu: 'Няни и бебиситтеры', descEn: 'Verified & experienced', descRu: 'Проверенные и опытные', path: '/babysitter', color: 'accent-purple' },
  { icon: Compass, labelEn: 'Kids Activities', labelRu: 'Активности для детей', descEn: 'Swimming, art, sports', descRu: 'Плавание, творчество, спорт', path: '/experiences?tag=family', color: 'accent-cyan' },
  { icon: Utensils, labelEn: 'Family Restaurants', labelRu: 'Семейные рестораны', descEn: 'Kids menus & play areas', descRu: 'Детское меню и игровые зоны', path: '/restaurants?tag=family', color: 'cluster-arrive' },
  { icon: Shield, labelEn: 'Family Insurance', labelRu: 'Семейная страховка', descEn: 'Health & travel coverage', descRu: 'Медицинская и тревел-страховка', path: '/insurance?type=family', color: 'cluster-live' },
];

export default function KidsLandingPage() {
  const { language } = useLanguage();
  const t = language === 'ru';
  const navigate = useNavigate();

  return (
    <LandingLayout
      icon={Baby}
      title={t ? 'Пхукет для детей' : 'Phuket for Kids'}
      subtitle={t ? 'Школы, врачи, активности — всё для семьи на острове' : 'Schools, doctors, activities — everything for families on the island'}
      gradient="from-accent via-accent to-accent"
    >
      <div className="px-4 py-8 max-w-lg mx-auto space-y-3">
        <LandingServiceChoices items={CATEGORIES} isRu={t} onNavigate={navigate} />
      </div>
    </LandingLayout>
  );
}
