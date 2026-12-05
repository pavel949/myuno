import { lazy, Suspense, useState } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';
import type { AuthSheetProps } from './AuthSheet';

const createComponent = () => lazy(() => import('./AuthSheet').then(module => ({ default: module.AuthSheet })));

/** Mounted on first request only; the provider and its consumer state stay stable. */
export function DeferredAuthSheet(props: AuthSheetProps) {
  const { language } = useLanguage();
  const [load, setLoad] = useState(() => ({ attempt: 0, Component: createComponent() }));
  const Sheet = load.Component;
  const retry = () => setLoad(previous => ({ attempt: previous.attempt + 1, Component: createComponent() }));
  const fallback = (failed: boolean) => (
    <ResponsiveModal open={props.open} onOpenChange={props.onOpenChange}
      title={pickLang(language, { ru: 'Вход в myUNO', en: 'Sign in to myUNO', th: 'เข้าสู่ระบบ myUNO' })} size="sm">
      <p role={failed ? 'alert' : 'status'}>{failed
        ? pickLang(language, { ru: 'Не удалось загрузить форму входа.', en: 'The sign-in form could not load.', th: 'ไม่สามารถโหลดแบบฟอร์มเข้าสู่ระบบได้' })
        : pickLang(language, { ru: 'Загружаем форму входа…', en: 'Loading sign-in…', th: 'กำลังโหลดแบบฟอร์มเข้าสู่ระบบ…' })}</p>
      {failed && <Button onClick={retry}>
        {pickLang(language, { ru: 'Попробовать снова', en: 'Try again', th: 'ลองอีกครั้ง' })}
      </Button>}
    </ResponsiveModal>
  );
  return <ErrorBoundary key={load.attempt} fallback={fallback(true)}>
    <Suspense fallback={fallback(false)}><Sheet {...props} /></Suspense>
  </ErrorBoundary>;
}
