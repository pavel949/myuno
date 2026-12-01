import type { ReactNode } from 'react';
import { SectionHeader } from '@/components/ds/SectionHeader';
import { HorizontalRail } from './HorizontalRail';

/** One section/scroll contract; individual domains own card facts and data states.
 * `layout="tiles"` renders uniform icon navigation tiles instead of a photo rail. */
export function HomeGallery({ id, title, description, href, linkLabel, children, state, className = '', layout = 'rail' }: {
  id: string; title: string; description?: string; href: string; linkLabel: string;
  children?: ReactNode; state?: ReactNode; className?: string; layout?: 'rail' | 'tiles';
}) {
  return <section className={`home-gallery home-container ds-section-surface--public ${className}`} aria-labelledby={id}>
    <SectionHeader title={title} subtitle={description} headingId={id} action={{ label: linkLabel, to: href }} size="lg" density="public" className="home-gallery-heading ds-section-header-with-content" />
    {state ?? (layout === 'tiles' ? <div className="home-tile-grid">{children}</div> : <HorizontalRail label={title}>{children}</HorizontalRail>)}
  </section>;
}
