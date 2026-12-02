import { creditUsedPct } from './credit';

describe('creditUsedPct', () => {
  it('calcula el % usado del cupo', () => {
    expect(creditUsedPct({ creditLimit: 1000, currentBalance: 250 })).toBe(25);
  });
  it('no pasa de 100 si la tarjeta está sobregirada', () => {
    expect(creditUsedPct({ creditLimit: 1000, currentBalance: 1500 })).toBe(100);
  });
  it('sin cupo definido es 0', () => {
    expect(creditUsedPct({ creditLimit: null, currentBalance: 500 })).toBe(0);
  });
});
