import React from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { LISTING_STEP_COUNT, useListingApplication } from '@/hooks/useListingApplication';
import { APP_ROUTES } from '@/lib/config/routes';
import { useWizardText } from './wizardText';

import { ListingTypeStep } from './steps/ListingTypeStep';
import { CategoryStep } from './steps/CategoryStep';
import { BasicInfoStep } from './steps/BasicInfoStep';
import { DetailsStep } from './steps/DetailsStep';
import { PhotosStep } from './steps/PhotosStep';
import { PricingStep } from './steps/PricingStep';
import { ContactStep } from './steps/ContactStep';
import { ReviewStep } from './steps/ReviewStep';
import { SuccessStep } from './steps/SuccessStep';

export function ListingWizard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useWizardText();
  const {
    draft, currentStep, isLoading, isSaving, setOffer, updateDraft, saveDraft, submitApplication, nextStep, prevStep, goToStep,
  } = useListingApplication();
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const titles = [
    t('Что вы хотите разместить?', 'What would you like to list?', 'คุณต้องการลงประกาศอะไร'),
    t('Категория', 'Category', 'หมวดหมู่'),
    t('Основные сведения', 'Basics', 'ข้อมูลหลัก'),
    t('Детали', 'Details', 'รายละเอียด'),
    t('Фотографии', 'Photos', 'รูปภาพ'),
    t('Цена', 'Price', 'ราคา'),
    t('Контакты', 'Contact', 'ข้อมูลติดต่อ'),
    t('Проверка и отправка', 'Review and send', 'ตรวจสอบและส่ง'),
  ];

  const handleSubmit = async () => {
    if (await submitApplication()) setIsSubmitted(true);
  };

  // Close returns to where the person came from; a direct visit has nowhere to return to and goes home.
  const handleClose = () => {
    if (currentStep > 0) void saveDraft();
    if (location.key !== 'default') navigate(-1);
    else navigate(APP_ROUTES.HOME);
  };

  if (isSubmitted) return <SuccessStep />;

  const step = { draft, onChange: updateDraft, onNext: nextStep, onBack: prevStep };
  const steps = [
    <ListingTypeStep key="type" value={draft.offer} onChange={setOffer} onNext={nextStep} />,
    <CategoryStep key="category" {...step} />,
    <BasicInfoStep key="basic" {...step} />,
    <DetailsStep key="details" {...step} />,
    <PhotosStep key="photos" {...step} />,
    <PricingStep key="pricing" {...step} />,
    <ContactStep key="contact" {...step} />,
    <ReviewStep key="review" draft={draft} onEdit={goToStep} onSubmit={handleSubmit} onBack={prevStep} isLoading={isLoading} />,
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95">
        <div className="flex h-14 items-center justify-between px-4">
          {currentStep > 0 ? (
            <Button variant="ghost" size="icon" className="size-11" onClick={prevStep} aria-label={t('Назад', 'Back', 'ย้อนกลับ')}>
              <ArrowLeft className="size-5" aria-hidden="true" />
            </Button>
          ) : <div className="size-11" />}
          <span className="text-sm font-medium text-muted-foreground" aria-label={t(`Шаг ${currentStep + 1} из ${LISTING_STEP_COUNT}`, `Step ${currentStep + 1} of ${LISTING_STEP_COUNT}`, `ขั้นตอน ${currentStep + 1} จาก ${LISTING_STEP_COUNT}`)}>
            {currentStep + 1} / {LISTING_STEP_COUNT}
          </span>
          <Button variant="ghost" size="icon" className="size-11" onClick={handleClose} aria-label={t('Закрыть', 'Close', 'ปิด')}>
            <X className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <Progress value={((currentStep + 1) / LISTING_STEP_COUNT) * 100} className="h-1" />
      </header>

      <main className="listing-wizard-body flex-1 py-6">
        <h1 className="mb-6 font-display text-2xl">{titles[currentStep]}</h1>
        {steps[currentStep]}
      </main>

      {isSaving && (
        <p role="status" className="fixed bottom-4 left-4 bg-muted px-3 py-2 text-sm text-muted-foreground">{t('Сохраняем…', 'Saving…', 'กำลังบันทึก…')}</p>
      )}
    </div>
  );
}
