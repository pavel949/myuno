import React, { useState } from 'react';
import { Languages, Loader2, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { useWizardText } from '../wizardText';
import { useAutoTranslate } from '@/hooks/useAutoTranslate';
import type { ListingApplicationDraft } from '@/hooks/useListingApplication';

type SourceLang = 'en' | 'ru' | 'th';

interface BasicInfoStepProps {
  draft: ListingApplicationDraft;
  onChange: (updates: Partial<ListingApplicationDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

const LANG_META: Record<SourceLang, { flag: string; label: string }> = {
  en: { flag: '🇬🇧', label: 'English' },
  ru: { flag: '🇷🇺', label: 'Русский' },
  th: { flag: '🇹🇭', label: 'ภาษาไทย' },
};

const TITLE_KEY: Record<SourceLang, keyof ListingApplicationDraft> = {
  en: 'title_en',
  ru: 'title_ru',
  th: 'title_th',
};
const DESC_KEY: Record<SourceLang, keyof ListingApplicationDraft> = {
  en: 'description_en',
  ru: 'description_ru',
  th: 'description_th',
};

export function BasicInfoStep({ draft, onChange, onNext, onBack }: BasicInfoStepProps) {
  const { language } = useLanguage();
  const { t } = useWizardText();
  const { translateMultiple, isTranslating } = useAutoTranslate();

  const sourceLang: SourceLang = (draft.source_lang as SourceLang) ?? (language === 'ru' || language === 'th' ? language : 'en');
  const titleKey = TITLE_KEY[sourceLang];
  const descKey = DESC_KEY[sourceLang];
  const sourceTitle = (draft[titleKey] as string) ?? '';
  const sourceDesc = (draft[descKey] as string) ?? '';

  const [hasTranslated, setHasTranslated] = useState(false);

  const placeholder = () => {
    if ((draft.offer === 'rent' || draft.offer === 'sale')) {
      return t('Например: Уютная вилла с бассейном', 'e.g. Cozy villa with pool', 'เช่น วิลล่าพร้อมสระว่ายน้ำ');
    }
    if (draft.offer === 'service') {
      return t('Например: Профессиональный массаж', 'e.g. Professional massage', 'เช่น นวดโดยผู้เชี่ยวชาญ');
    }
    return t('Например: Морская прогулка на закате', 'e.g. Sunset boat trip', 'เช่น ล่องเรือชมพระอาทิตย์ตก');
  };

  const setSourceLang = (lang: SourceLang) => {
    onChange({ source_lang: lang });
    setHasTranslated(false);
  };

  const handleAutoTranslate = async () => {
    if (!sourceTitle.trim()) return;
    const targets: SourceLang[] = (['en', 'ru', 'th'] as SourceLang[]).filter((l) => l !== sourceLang);

    const updates: Record<string, string> = {};
    for (const target of targets) {
      const fields: Record<string, string> = {};
      if (sourceTitle.trim()) fields.title = sourceTitle;
      if (sourceDesc.trim()) fields.description = sourceDesc;
      if (Object.keys(fields).length === 0) continue;
      const result = await translateMultiple(fields, target);
      if (result.title) updates[TITLE_KEY[target] as string] = result.title;
      if (result.description) updates[DESC_KEY[target] as string] = result.description;
    }
    onChange(updates as Partial<ListingApplicationDraft>);
    setHasTranslated(true);
  };


  const isValid = sourceTitle.length >= 5;

  return (
    <div className="space-y-6">
      {/* Source language selector */}
      <div className="space-y-2">
        <Label>{t('Язык заполнения', 'Input language', 'ภาษาที่กรอก')}</Label>
        <div className="flex gap-2">
          {(['en', 'ru', 'th'] as SourceLang[]).map((lang) => (
            <Button
              key={lang}
              type="button"
              size="sm"
              variant={sourceLang === lang ? 'default' : 'outline'}
              onClick={() => setSourceLang(lang)}
            >
              <span className="mr-2">{LANG_META[lang].flag}</span>
              {LANG_META[lang].label}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {t('Заполните на удобном языке — система переведёт автоматически на остальные.', 'Fill in any language — the system will translate to the others automatically.', 'กรอกเป็นภาษาใดก็ได้ ระบบจะแปลเป็นภาษาอื่นให้')}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="source_title">
          {t('Название', 'Title', 'ชื่อประกาศ')} ({LANG_META[sourceLang].label}) *
        </Label>
        <Input
          id="source_title"
          value={sourceTitle}
          onChange={(e) => onChange({ [titleKey]: e.target.value } as Partial<ListingApplicationDraft>)}
          placeholder={placeholder()}
          dir={sourceLang === 'th' ? 'ltr' : 'auto'}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="source_desc">
          {t('Описание', 'Description', 'รายละเอียด')} ({LANG_META[sourceLang].label})
        </Label>
        <Textarea
          id="source_desc"
          value={sourceDesc}
          onChange={(e) => onChange({ [descKey]: e.target.value } as Partial<ListingApplicationDraft>)}
          placeholder={t('Расскажите подробнее...', 'Tell us more...', 'เล่ารายละเอียดเพิ่มเติม')}
          rows={4}
        />
      </div>

      {/* Auto-translate */}
      <div className="rounded-none border border-border bg-muted/40 p-3 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>
              {t('Автоматический перевод на остальные языки', 'Automatic translation to other languages', 'แปลเป็นภาษาอื่นอัตโนมัติ')}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleAutoTranslate}
            disabled={!sourceTitle.trim() || isTranslating}
          >
            {isTranslating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('Перевожу...', 'Translating...', 'กำลังแปล…')}
              </>
            ) : (
              <>
                <Languages className="mr-2 h-4 w-4" />
                {t('Перевести автоматически', 'Auto-translate', 'แปลอัตโนมัติ')}
              </>
            )}
          </Button>
        </div>

        {(['en', 'ru', 'th'] as SourceLang[])
          .filter((l) => l !== sourceLang)
          .map((lang) => {
            const translatedTitle = (draft[TITLE_KEY[lang]] as string) ?? '';
            const d = (draft[DESC_KEY[lang]] as string) ?? '';
            return (
              <div key={lang} className="space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <span>{LANG_META[lang].flag}</span>
                  <span className="font-medium">{LANG_META[lang].label}</span>
                  {translatedTitle && (
                    <Badge variant="outline" className="text-xs">
                      <Languages className="mr-1 h-3 w-3" />
                      {t('Автоперевод', 'Auto', 'แปลอัตโนมัติ')}
                    </Badge>
                  )}
                </div>
                <Input
                  value={translatedTitle}
                  onChange={(e) =>
                    onChange({ [TITLE_KEY[lang]]: e.target.value } as Partial<ListingApplicationDraft>)
                  }
                  placeholder={t('Будет заполнено автоматически', 'Will be filled automatically', 'ระบบจะกรอกให้อัตโนมัติ')}
                  className="bg-background"
                />
                <Textarea
                  value={d}
                  onChange={(e) =>
                    onChange({ [DESC_KEY[lang]]: e.target.value } as Partial<ListingApplicationDraft>)
                  }
                  placeholder={t('Описание будет переведено', 'Description will be translated', 'รายละเอียดจะถูกแปล')}
                  rows={2}
                  className="bg-background"
                />
              </div>
            );
          })}

        {hasTranslated && (
          <p className="text-xs text-muted-foreground">
            {t('Проверьте переводы и при необходимости отредактируйте вручную.', 'Review the translations and edit if needed.', 'ตรวจคำแปลและแก้ไขได้หากจำเป็น')}
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          {t('Назад', 'Back', 'ย้อนกลับ')}
        </Button>
        <Button onClick={onNext} className="flex-1" disabled={!isValid}>
          {t('Продолжить', 'Continue', 'ดำเนินการต่อ')}
        </Button>
      </div>
    </div>
  );
}
