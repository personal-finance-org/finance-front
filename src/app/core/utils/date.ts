/** Fecha local "YYYY-MM-DD" para campos de fecha. */
export const todayStr = () => toDateInput(new Date());
export const toDateInput = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
/** Convierte "YYYY-MM-DD" a ISO al mediodía local (evita saltos de día por zona horaria). */
export const dateToIso = (s: string) => new Date(`${s}T12:00:00`).toISOString();

export const currentMonth = () => todayStr().slice(0, 7);
export const shiftMonth = (m: string, delta: number) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
/** "2026-11" → "Noviembre de 2026" / "November 2026" / "Novembro de 2026". */
export const monthName = (m: string, locale: string, short = false) => {
  const [y, mo] = m.split('-').map(Number);
  const s = new Date(y, mo - 1, 1).toLocaleDateString(locale, { month: short ? 'short' : 'long', year: short ? '2-digit' : 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const shortMonth = (y: number, mo: number, locale: string) => {
  const s = new Date(y, mo - 1, 1).toLocaleDateString(locale, { month: 'short' }).replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
