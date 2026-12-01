ALTER TABLE public.life_tasks
  ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS life_tasks_category_id_idx
  ON public.life_tasks (category_id) WHERE category_id IS NOT NULL;

COMMENT ON COLUMN public.life_tasks.category_id IS
  'Optional canonical service category this Life OS step resolves to. Discovery link only: grants no booking, pricing, inventory or payment authority.';