import { AttributionControl } from 'maplibre-gl';
import { describe, expect, it, vi } from 'vitest';

// Exercise the installed library's real attribution sanitizer, not a local substitute.
describe('MapLibre attribution security', () => {
  it.each(['custom', 'source'])('removes adjacent dangerous attributes from %s attribution', kind => {
    const html = '<details open onload="1" ontoggle="window.__mapAudit=1">Map credits</details><a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
    const control = new AttributionControl({ compact: false, ...(kind === 'custom' ? { customAttribution: html } : {}) });
    const map = {
      style: { tileManagers: kind === 'source' ? { source: { used: true, getSource: () => ({ attribution: html }) } } : {} },
      _getUIString: (key: string) => key,
      getCanvasContainer: () => document.createElement('div'),
      on: vi.fn(), off: vi.fn(),
    };
    const root = control.onAdd(map as unknown as Parameters<typeof control.onAdd>[0]);
    expect(root.textContent).toContain('Map credits');
    expect(root.querySelector('a')?.getAttribute('href')).toBe('https://www.openstreetmap.org/copyright');
    expect([...root.querySelectorAll('*')].flatMap(node => [...node.attributes].map(attribute => attribute.name)).filter(name => name.startsWith('on'))).toEqual([]);
    control.onRemove();
  });
});
