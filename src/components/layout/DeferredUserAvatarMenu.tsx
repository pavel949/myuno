import { lazy, Suspense, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';

const createComponent = () => lazy(() => import('@/components/layout/UserAvatarMenu').then(module => ({ default: module.UserAvatarMenu })));

/** Guest headers never mount this component or download private account controls. */
export function DeferredUserAvatarMenu(props: { compact?: boolean; consumerHeader?: boolean }) {
  const { language } = useLanguage();
  const [load, setLoad] = useState(() => ({ attempt: 0, Component: createComponent() }));
  const Menu = load.Component;
  const retry = () => setLoad(previous => ({ attempt: previous.attempt + 1, Component: createComponent() }));
  const loadingLabel = pickLang(language, { ru: 'Загружаем меню аккаунта', en: 'Loading account menu', th: 'กำลังโหลดเมนูบัญชี' });
  const retryLabel = pickLang(language, { ru: 'Повторить загрузку меню', en: 'Retry account menu', th: 'ลองโหลดเมนูบัญชีอีกครั้ง' });
  return <ErrorBoundary key={load.attempt} fallback={
    <Button variant="outline" size="icon" className="shrink-0 rounded-full" onClick={retry} aria-label={retryLabel} title={retryLabel}>
      <RefreshCw aria-hidden="true" />
    </Button>
  }>
    <Suspense fallback={<Button variant="outline" size="icon" className="shrink-0 rounded-full" disabled aria-busy="true" aria-label={loadingLabel}>…</Button>}>
      <Menu {...props} />
    </Suspense>
  </ErrorBoundary>;
}
