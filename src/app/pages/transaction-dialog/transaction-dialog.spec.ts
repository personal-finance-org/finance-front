import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { TransactionDialog } from './transaction-dialog';

describe('TransactionDialog', () => {
  let fixture: ComponentFixture<TransactionDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionDialog],
      providers: [provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('compra con tarjeta a cuotas: vista previa y campos para la API', () => {
    const c = fixture.componentInstance as any;
    c.cards.set([{ _id: 'd1', name: 'Visa', type: 'credit_card', status: 'active', interestRateAnnual: 26.82, availableCredit: 5000 }]);
    c.form.patchValue({ type: 'expense', amount: 1200, source: 'c:d1', installments: 12 });
    expect(c.showInstallments()).toBe(true);
    const p = c.plan();
    expect(p.firstInstallment).toBeCloseTo(124, 0); // capital 100 + ~2 % de 1.200
    expect(p.totalInterest).toBeCloseTo(156, 0);
    expect(c.planBody()).toEqual({ installments: 12, installmentInterest: true }); // tasa vacía = la de la tarjeta

    c.form.patchValue({ installmentInterest: false });
    expect(c.plan()).toMatchObject({ firstInstallment: 100, totalInterest: 0 });
    expect(c.planBody()).toEqual({ installments: 12, installmentInterest: false });

    c.form.patchValue({ installmentInterest: true, installmentRateEA: 30 });
    expect(c.planBody()).toEqual({ installments: 12, installmentInterest: true, installmentRateEA: 30 });
  });

  it('sin tarjeta no hay cuotas', () => {
    const c = fixture.componentInstance as any;
    c.form.patchValue({ type: 'expense', amount: 100, source: 'a:x' });
    expect(c.showInstallments()).toBe(false);
    expect(c.plan()).toBeNull();
  });
});
