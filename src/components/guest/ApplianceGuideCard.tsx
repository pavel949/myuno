import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ApplianceGuide } from '@/hooks/usePropertyGuidebook';

/** Callers retain the public/authenticated read and admission boundary. */
export function ApplianceGuideCard({ guide, isRu }: { guide: ApplianceGuide; isRu: boolean }) {
  return <div className="p-3 bg-muted rounded-none">
    <div className="flex items-start justify-between">
      <div>
        <p className="font-medium">{isRu && guide.name_ru ? guide.name_ru : guide.name}</p>
        <p className="text-sm text-muted-foreground mt-1">{isRu && guide.instructions_ru ? guide.instructions_ru : guide.instructions}</p>
      </div>
      {guide.video_url && <Button variant="ghost" size="icon" asChild>
        <a href={guide.video_url} target="_blank" rel="noopener noreferrer" aria-label={isRu ? 'Смотреть видео' : 'Watch video'}><Play className="w-4 h-4" /></a>
      </Button>}
    </div>
  </div>;
}
