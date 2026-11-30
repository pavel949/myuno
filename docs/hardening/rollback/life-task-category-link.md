# Rollback — life_tasks.category_id (migration 0045)

Additive discovery link only; no RLS, grant, booking, pricing or payment change.

Live data set with owner approval (2026-11-30):
- `leisure.celebration.flowers` → category `flowers`
- `family.childcare.babysitter` → category `babysitter`

Rollback order (forward migration, never edit 0045):
1. Deploy frontend without `category:categories(...)` in `useLifeTasks` / `LifeOSStructureTab` selects.
2. `UPDATE public.life_tasks SET category_id = NULL;` (optional, to unlink only)
3. `DROP INDEX IF EXISTS public.life_tasks_category_id_idx; ALTER TABLE public.life_tasks DROP COLUMN IF EXISTS category_id;`

Security posture is unchanged by rollback: `life_tasks` and `categories` keep their existing public-read policies.
