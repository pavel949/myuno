import { expect, it } from 'vitest';
import { formatPlanningBaht } from '../formatPlanningBaht';
it.each([[NaN, '—'], [Infinity, '—'], [-Infinity, '—'], [0, '฿0'], [499.6, `฿${(500).toLocaleString()}`], [-499.6, `฿${(-500).toLocaleString()}`], [1000, '฿1K'], [-1500, '฿-2K'], [999999, '฿1000K'], [1000000, '฿1.00M'], [1234567, '฿1.23M'], [-1234567, '฿-1.23M']])('preserves planning display for %s', (value, expected) => expect(formatPlanningBaht(value as number)).toBe(expected));
