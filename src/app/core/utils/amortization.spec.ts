import { amortization, extraPaymentSavings, fixedPayment } from './amortization';

describe('amortization', () => {
  it('sin interés: la cuota es todo capital', () => {
    const p = amortization(1000, 0, 250);
    expect(p.months).toBe(4);
    expect(p.totalInterest).toBe(0);
    expect(p.rows[3]).toMatchObject({ payment: 250, balance: 0 });
  });

  it('con interés: el primer mes casi todo es interés y la última cuota es lo que falta', () => {
    const p = amortization(10000, 26.82, 1000); // ~2 % mensual
    expect(p.rows[0].interest).toBeCloseTo(200, 0);
    expect(p.rows[0].capital).toBeCloseTo(800, 0);
    expect(p.months).toBe(12);
    expect(p.rows.at(-1)!.balance).toBe(0);
    expect(p.rows.at(-1)!.payment).toBeLessThan(1000);
    expect(p.totalInterest).toBeGreaterThan(1000);
  });

  it('si la cuota no cubre los intereses, nunca se paga', () => {
    expect(amortization(10000, 26.82, 150).neverPaid).toBe(true);
  });

  it('un abono extra ahorra meses e intereses', () => {
    const s = extraPaymentSavings(10000, 26.82, 1000, 2000);
    expect(s.monthsSaved).toBeGreaterThan(0);
    expect(s.interestSaved).toBeGreaterThan(0);
    expect(s.withExtra.months).toBeLessThan(s.base.months);
  });

  it('cuota fija (sistema francés) y que la tabla la liquide justo en el plazo', () => {
    expect(fixedPayment(1200, 0, 12)).toBe(100);
    const pay = fixedPayment(10_000_000, 26.82, 36)!; // ~2 % mensual a 36 meses
    expect(pay).toBeGreaterThan(390_000);
    expect(pay).toBeLessThan(395_000);
    expect(amortization(10_000_000, 26.82, pay).months).toBe(36);
    expect(fixedPayment(0, 20, 12)).toBeNull();
    expect(fixedPayment(1000, 20, 0)).toBeNull();
  });
});
