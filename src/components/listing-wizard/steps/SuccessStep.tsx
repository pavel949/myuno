import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/lib/config/routes';
import { useWizardText } from '../wizardText';

export function SuccessStep() {
  const { t } = useWizardText();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <div className="flex size-20 items-center justify-center rounded-full bg-success/10">
        <CheckCircle2 className="size-10 text-success" aria-hidden="true" />
      </div>
      <div className="space-y-3">
        <h1 className="font-display text-2xl">{t('Заявка отправлена', 'Application sent', 'ส่งคำขอแล้ว')}</h1>
        <p className="text-muted-foreground">
          {t('Сотрудники myUNO проверят заявку и свяжутся с вами, если потребуются уточнения. Статус заявки доступен на странице «Мои заявки».',
            'The myUNO team will review the application and contact you if details need clarifying. You can follow its status on the "My applications" page.',
            'ทีมงาน myUNO จะตรวจสอบคำขอและติดต่อกลับหากต้องการข้อมูลเพิ่มเติม ติดตามสถานะได้ที่หน้า “คำขอของฉัน”')}
        </p>
      </div>
      <div className="flex w-full flex-col gap-3 sm:w-auto">
        <Button asChild size="lg" className="min-h-11">
          <Link to={APP_ROUTES.PARTNER_STATUS}>{t('Мои заявки', 'My applications', 'คำขอของฉัน')}<ArrowRight className="ml-2 size-4" aria-hidden="true" /></Link>
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <Link to={APP_ROUTES.HOME}>{t('На главную', 'Home', 'หน้าแรก')}</Link>
        </Button>
      </div>
    </div>
  );
}
