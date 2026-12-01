/** Offerings under one Life OS step: real public providers of the step's category, or the category section. */
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Star } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useLifeTaskOfferings } from '@/hooks/useLifeOS';
import { taskCategoryPath, taskOfferingSource, type LifeTaskCategory } from '@/lib/lifeos/taskOfferings';

export function LifeTaskOfferings({ category, isRu }: { category: LifeTaskCategory; isRu: boolean }) {
  const hasList = Boolean(taskOfferingSource(category));
  const offerings = useLifeTaskOfferings(category);
  const path = taskCategoryPath(category);
  const name = isRu ? category.name_ru : category.name_en;
  const items = offerings.data ?? [];
  if (!hasList && !path) return null;

  return <div className="border-t border-border pt-3">
    <p className="mb-2 text-sm font-medium text-foreground">{name}</p>
    {hasList && offerings.isLoading && <div className="space-y-2"><Skeleton className="h-14 w-full" /><Skeleton className="h-14 w-full" /></div>}
    {hasList && offerings.isError && <p role="alert" className="text-sm text-destructive">{isRu ? 'Не удалось загрузить список. Обновите страницу.' : 'Could not load the list. Please refresh.'}</p>}
    {hasList && offerings.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{isRu ? 'Сейчас нет доступных предложений. Отправьте заявку — команда подберёт вариант.' : 'No offers are available right now. Send a request and the team will find an option.'}</p>}
    {items.length > 0 && <ul className="space-y-2">{items.map(o => <li key={o.id}>
      <Link to={o.href} className="ds-focus flex min-h-14 items-center gap-3 rounded-[var(--bible-radius-card)] border border-border bg-background p-2 hover:bg-muted">
        {o.image
          ? <img src={o.image} alt="" loading="lazy" className="size-10 shrink-0 rounded-[var(--bible-radius-card)] object-cover" />
          : <span aria-hidden="true" className="size-10 shrink-0 rounded-[var(--bible-radius-card)] bg-muted" />}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-sm font-medium text-foreground">
            <span className="truncate">{isRu ? o.title_ru : o.title_en}</span>
            {o.is_verified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label={isRu ? 'Проверено' : 'Verified'} />}
          </span>
          {o.review_count > 0 && o.rating != null && <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <Star className="size-3" aria-hidden="true" />{Number(o.rating).toFixed(1)} · {o.review_count}
          </span>}
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>)}</ul>}
    {path && <Link to={path} className="ds-focus mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium underline underline-offset-4">
      {isRu ? `Открыть раздел «${name}»` : `Open the ${name} section`}<ArrowRight className="size-4" aria-hidden="true" />
    </Link>}
  </div>;
}
