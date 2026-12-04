import { lazy, Suspense, useState } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';

const createComponent = () => lazy(() => import('./UserAvatarMenu').then(module => ({ default: module.UserAvatarMenu })));

/** Guest headers never mount this component or download private account controls. */
export function DeferredUserAvatarMenu(props: { compact?: boolean; consumerHeader?: boolean }) {
  const { language } = useLanguage();
  const [load, setLoad] = useState(() => ({ attempt: 0, Component: createComponent() }));
  const Menu = load.Component;
  const retry = () => setLoad(previous => ({ attempt: previous.attempt + 1, Component: createComponent() }));
  const loadingLabel = pickLang(language, { ru: 'Загружаем меню аккаунта', en: 'Loading account menu', th: 'กำลังโหลดเมนูบัญชี' });
  return <ErrorBoundary key={load.attempt} fallback={
    <Button variant="outline" onClick={retry}>
      {pickLang(language, { ru: 'Повторить загрузку меню', en: 'Retry account menu', th: 'ลองโหลดเมนูบัญชีอีกครั้ง' })}
    </Button>
  }>
    <Suspense fallback={<Button variant="outline" disabled aria-busy="true" aria-label={loadingLabel}>…</Button>}>
      <Menu {...props} />
    </Suspense>
  </ErrorBoundary>;
}
