import {
  currentMonth,
  dateToIso,
  monthName,
  shiftMonth,
  shortMonth,
  todayStr,
  toDateInput,
} from './date';

describe('date utils', () => {
  it('toDateInput formatea YYYY-MM-DD en hora local', () => {
    expect(toDateInput(new Date(2026, 10, 5))).toBe('2026-11-05');
  });

  it('todayStr y currentMonth son coherentes', () => {
    expect(todayStr().slice(0, 7)).toBe(currentMonth());
  });

  it('dateToIso conserva el día (mediodía local)', () => {
    expect(new Date(dateToIso('2026-11-05')).getDate()).toBe(5);
  });

  it('shiftMonth avanza y retrocede cruzando el año', () => {
    expect(shiftMonth('2026-11', 2)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('monthName y shortMonth capitalizan', () => {
    expect(monthName('2026-11', 'es-CO')).toMatch(/^Noviembre/);
    expect(shortMonth(2026, 11, 'es-CO')).toMatch(/^N/);
  });
});
