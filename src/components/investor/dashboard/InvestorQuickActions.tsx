import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/lib/config/routes';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Search, FileText } from 'lucide-react';

export function InvestorQuickActions() {
  const { language } = useLanguage();
  const isRu = language === 'ru';
  const isTh = language === 'th';

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" asChild>
        <Link to={APP_ROUTES.INVEST}>
          <Search className="size-4" aria-hidden="true" />
          {isRu ? 'Смотреть проекты' : isTh ? 'ดูโปรเจกต์' : 'Browse Projects'}
        </Link>
      </Button>
      <Button variant="outline" asChild>
        <a href="#investment-applications">
          <FileText className="size-4" aria-hidden="true" />
          {isRu ? 'Мои заявки' : isTh ? 'ใบสมัครของฉัน' : 'My Applications'}
        </a>
      </Button>
    </div>
  );
}
