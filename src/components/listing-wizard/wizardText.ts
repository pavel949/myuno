import { useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang, type LangValues } from '@/lib/i18n/pickLang';

/** Co-located RU / EN / TH strings for the listing form. */
export function useWizardText() {
  const { language } = useLanguage();
  const t = useCallback((ru: string, en: string, th?: string) => pickLang(language, { ru, en, th }), [language]);
  const pick = useCallback((values: LangValues) => pickLang(language, values), [language]);
  const label = useCallback(
    (option: { labelEn: string; labelRu: string; labelTh?: string }) => pickLang(language, { ru: option.labelRu, en: option.labelEn, th: option.labelTh }),
    [language],
  );
  return { language, t, pick, label };
}
