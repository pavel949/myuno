import React from 'react';
import { Button } from '@/components/ui/button';
import { useWizardText } from '../wizardText';
import { useAuth } from '@/contexts/AuthContext';
import { UnifiedMediaUploader } from '@/components/upload/UnifiedMediaUploader';
import type { ListingApplicationDraft } from '@/hooks/useListingApplication';
import { AlertCircle } from 'lucide-react';

interface PhotosStepProps {
  draft: ListingApplicationDraft;
  onChange: (updates: Partial<ListingApplicationDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function PhotosStep({ draft, onChange, onNext, onBack }: PhotosStepProps) {
  const { user } = useAuth();
  const { t } = useWizardText();
  const images = draft.images || [];
  
  const handleImagesChange = (urls: string | string[]) => {
    const imageArray = Array.isArray(urls) ? urls : urls ? [urls] : [];
    onChange({ 
      images: imageArray,
      cover_image: imageArray[0] || undefined 
    });
  };
  
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">
        {t('Добавьте фотографии для вашего листинга. Первое фото станет обложкой.', 'Add photos for your listing. The first photo will be the cover.', 'เพิ่มรูปภาพของประกาศ รูปแรกจะเป็นภาพปก')}
      </p>
      
      {!user && (
        <div className="flex items-start gap-3 bg-warning/10 border border-warning/30 rounded-none p-4">
          <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium">
              {t('Войдите для загрузки фото', 'Sign in to upload photos', 'เข้าสู่ระบบเพื่ออัปโหลดรูป')}
            </p>
            <p className="text-muted-foreground mt-1">
              {t('Вы сможете добавить фотографии после авторизации.', 'You can add photos after signing in.', 'เพิ่มรูปได้หลังเข้าสู่ระบบ')}
            </p>
          </div>
        </div>
      )}
      
      <UnifiedMediaUploader
        mode="gallery"
        value={images}
        onChange={handleImagesChange}
        folder="listing-applications"
        maxItems={10}
        enableCloudImport={true}
        enableUrlImport={true}
        enableEditing={true}
        enableQualityTips={true}
        disabled={!user}
      />
      
      <p className="text-xs text-muted-foreground">
        {t('Рекомендуем добавить минимум 3 фотографии. Максимум 10.', 'We recommend adding at least 3 photos. Maximum 10.', 'แนะนำอย่างน้อย 3 รูป สูงสุด 10 รูป')}
      </p>
      
      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          {t('Назад', 'Back', 'ย้อนกลับ')}
        </Button>
        <Button onClick={onNext} className="flex-1">
          {t('Продолжить', 'Continue', 'ดำเนินการต่อ')}
        </Button>
      </div>
    </div>
  );
}
