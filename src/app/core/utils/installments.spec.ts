import { installmentSummary, monthlyRateFromEA } from './installments';

describe('installments', () => {
  it('EA a mensual', () => {
    expect(monthlyRateFromEA(26.82)).toBeCloseTo(0.02, 4);
  });
  it('sin interés: cuotas iguales', () => {
    expect(installmentSummary({ amount: 600, installments: 6, withInterest: false, rateEA: 30 })).toMatchObject({ firstInstallment: 100, lastInstallment: 100, totalInterest: 0, total: 600 });
  });
  it('con interés: la primera cuota es la más alta', () => {
    const s = installmentSummary({ amount: 1200, installments: 12, withInterest: true, rateEA: 26.82 });
    expect(s.firstInstallment).toBeCloseTo(124, 0);
    expect(s.lastInstallment).toBeCloseTo(102, 0);
    expect(s.totalInterest).toBeCloseTo(156, 0);
  });
});
