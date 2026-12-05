import { expect, it } from 'vitest';
import { monthCalendarDays } from '../monthCalendarDays';
const civil = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()];
it.each([
  [2024, 2, [2024, 1, 29], [2024, 3, 10]],
  [2026, 12, [2026, 11, 30], [2027, 1, 10]],
  [2026, 6, [2026, 6, 1], [2026, 7, 12]],
  [2026, 3, [2026, 2, 23], [2026, 4, 5]],
])('creates six civil weeks for %s/%s including leap/DST/year boundaries', (year, month, first, last) => {
  const input = new Date(year as number, (month as number) - 1, 15, 17); const stamp = input.getTime();
  const days = monthCalendarDays(input);
  expect(days).toHaveLength(42); expect(civil(days[0])).toEqual(first); expect(civil(days[41])).toEqual(last);
  expect(days[0].getDay()).toBe(1); expect(days[41].getDay()).toBe(0); expect(input.getTime()).toBe(stamp);
  for (let index = 0; index < days.length; index++) {
    expect(days[index].getHours()).toBe(0);
    if (index) { const next = new Date(days[index - 1]); next.setDate(next.getDate() + 1); expect(civil(days[index])).toEqual(civil(next)); }
  }
});
