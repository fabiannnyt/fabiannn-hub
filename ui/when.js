// Wanneer valt een afspraak? Gedeeld door de app en de meldingen op de server. Dagen zijn JJJJ-MM-DD, tijden UU:MM.
const ms = (day) => Date.parse(day + 'T00:00Z');
export const weekdayOf = (day) => new Date(ms(day)).getUTCDay();
export const shiftDay = (day, n) => new Date(ms(day) + n * 864e5).toISOString().slice(0, 10);
const week = (day) => Math.floor((ms(day) / 864e5 + 3) / 7);
export const daysOf = (e) => e.days || (e.weekday == null ? [] : [e.weekday]);
export function occurs(e, day) {
  if (e.date) return e.date === day;
  if (!daysOf(e).includes(weekdayOf(day)) || (e.skip || []).includes(day)) return false;
  if ((e.from && day < e.from) || (e.until && day > e.until)) return false;
  return !(e.every === 2 && e.from && (week(day) - week(e.from)) % 2);
}
