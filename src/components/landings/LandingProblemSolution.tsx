import { CheckCircle } from 'lucide-react';

export function LandingProblemSolution({ problem, solution }: { problem: string; solution: string }) {
  return <div className="flex gap-3">
    <div className="flex flex-col items-center gap-1 flex-shrink-0 pt-0.5">
      <div className="w-5 h-5 rounded-full bg-destructive/15 flex items-center justify-center"><span className="text-destructive text-xs font-bold">✕</span></div>
      <div className="w-px h-full bg-border" />
      <div className="w-5 h-5 rounded-full bg-success/15 flex items-center justify-center"><CheckCircle className="w-3 h-3 text-success" /></div>
    </div>
    <div><p className="text-sm text-muted-foreground line-through decoration-destructive/40">{problem}</p><p className="text-sm font-medium text-foreground mt-1.5">{solution}</p></div>
  </div>;
}
