import { startOfMonth } from 'date-fns';

/** Six Monday-first weeks, using civil-date arithmetic in the current timezone. */
export function monthCalendarDays(month: Date): Date[] {
  const start = startOfMonth(month);
  const padding = start.getDay() === 0 ? 6 : start.getDay() - 1;
  start.setDate(start.getDate() - padding);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(day.getDate() + index);
    return day;
  });
}
