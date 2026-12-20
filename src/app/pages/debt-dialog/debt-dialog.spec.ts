import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { DebtDialog } from './debt-dialog';

describe('DebtDialog', () => {
  let fixture: ComponentFixture<DebtDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DebtDialog],
      providers: [provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(DebtDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('calcula la cuota con monto, tasa y plazo, y respeta la que se escriba a mano', () => {
    const c = fixture.componentInstance as any;
    c.form.patchValue({ type: 'loan', originalAmount: 10_000_000, interestRateAnnual: 26.82, termMonths: 36 });
    fixture.detectChanges();
    const pay = c.form.controls.minimumPayment.value;
    expect(pay).toBeGreaterThan(390_000);
    expect(pay).toBeLessThan(395_000);

    // el banco cobra otra: se respeta aunque cambie el plazo
    c.form.controls.minimumPayment.setValue(400_000);
    c.form.patchValue({ termMonths: 24 });
    fixture.detectChanges();
    expect(c.form.controls.minimumPayment.value).toBe(400_000);
    expect(c.manualPayment()).toBe(true);

    // "Usar esa" vuelve al cálculo y lo sigue
    c.useSuggested();
    expect(c.form.controls.minimumPayment.value).toBe(c.suggestedPayment());
    c.form.patchValue({ termMonths: 12 });
    fixture.detectChanges();
    expect(c.form.controls.minimumPayment.value).toBe(c.suggestedPayment());
  });

  it('en tarjetas no calcula cuota', () => {
    const c = fixture.componentInstance as any;
    c.form.patchValue({ type: 'credit_card', originalAmount: 1000, interestRateAnnual: 30, termMonths: 12 });
    expect(c.suggestedPayment()).toBeNull();
  });

  it('la cuota calculada suma el seguro fijo', () => {
    const c = fixture.componentInstance as any;
    c.form.patchValue({ type: 'loan', originalAmount: 1200, interestRateAnnual: 0, termMonths: 12, insuranceMonthly: 2789 });
    fixture.detectChanges();
    expect(c.form.controls.minimumPayment.value).toBe(100 + 2789);
  });

  it('al crear, la cuota sale del valor original y el plazo total aunque hoy se deba menos', () => {
    const c = fixture.componentInstance as any;
    c.form.patchValue({ type: 'loan', originalAmount: 3_000_000, currentBalance: 2_658_047, interestRateAnnual: 24.9, termMonths: 60, insuranceMonthly: 2789 });
    fixture.detectChanges();
    expect(c.form.controls.minimumPayment.value).toBe(86_401); // no 76.870 (saldo de hoy a 60 meses)
  });
});
