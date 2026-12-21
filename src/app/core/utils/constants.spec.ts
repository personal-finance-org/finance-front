import { ACCOUNT_ICONS, ACCOUNT_TYPES, DEBT_ICONS, DEBT_TYPES, FREQUENCIES } from './constants';

describe('constants', () => {
  it('cada tipo de cuenta y de deuda tiene icono', () => {
    ACCOUNT_TYPES.forEach((t) => expect(ACCOUNT_ICONS[t]).toBeTruthy());
    DEBT_TYPES.forEach((t) => expect(DEBT_ICONS[t]).toBeTruthy());
  });

  it('define las frecuencias soportadas', () => {
    expect([...FREQUENCIES]).toEqual(['weekly', 'biweekly', 'monthly', 'bimonthly', 'yearly']);
  });
});
