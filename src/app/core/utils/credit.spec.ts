import { Debt } from '../models/models';
import { creditUsedPct, cardUpToDate, usableCards } from './credit';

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

  it('tarjetas para pagar: solo de crédito y no canceladas', () => {
    const d = (id: string, type: string, status: string) => ({ _id: id, type, status }) as unknown as Debt;
    expect(usableCards([d('1', 'credit_card', 'active'), d('2', 'credit_card', 'closed'), d('3', 'loan', 'active')]).map((x) => x._id)).toEqual(['1']);
  });

  it('una tarjeta vigente en 0 está al día', () => {
    expect(cardUpToDate({ type: 'credit_card', status: 'active', currentBalance: 0 })).toBe(true);
    expect(cardUpToDate({ type: 'credit_card', status: 'active', currentBalance: 10 })).toBe(false);
    expect(cardUpToDate({ type: 'credit_card', status: 'closed', currentBalance: 0 })).toBe(false);
    expect(cardUpToDate({ type: 'loan', status: 'active', currentBalance: 0 })).toBe(false);
  });
});
