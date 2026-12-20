import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { DrawDialog } from './draw-dialog';

describe('DrawDialog', () => {
  let fixture: ComponentFixture<DrawDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DrawDialog],
      providers: [provideTestDialog({ _id: 'L', name: 'Cupo', availableCredit: 500_000, insuranceRate: 0.17 } as never)],
    }).compileComponents();
    fixture = TestBed.createComponent(DrawDialog);
    fixture.detectChanges();
  });

  it('obligación del extracto: envía lo que se debe hoy y la fecha del último pago', async () => {
    const c = fixture.componentInstance as any;
    expect(c.form.controls.insuranceRate.value).toBe(0.17); // el seguro del cupo por defecto
    c.form.patchValue({ reference: '38581013615', amount: 3_000_000, interestRateAnnual: 24.89, minimumPayment: 88_256, currentBalance: 2_689_530, lastPaymentDate: '2026-12-15' });
    const spy = vi.spyOn(c.api, 'addDraw').mockResolvedValue({});
    await c.save();
    expect(spy).toHaveBeenCalledWith('L', expect.objectContaining({ reference: '38581013615', amount: 3_000_000, currentBalance: 2_689_530, minimumPayment: 88_256, insuranceRate: 0.17 }));
    expect(spy.mock.calls[0][1]).not.toHaveProperty('accountId');
  });

  it('desembolso nuevo: calcula la cuota y no deja pasar del cupo', async () => {
    const c = fixture.componentInstance as any;
    c.form.patchValue({ mode: 'new', amount: 100_000, interestRateAnnual: 25.78, installments: 36 });
    fixture.detectChanges();
    expect(c.form.controls.minimumPayment.value).toBe(3_879);
    c.form.patchValue({ amount: 600_000 });
    expect(c.exceeds()).toBe(true);
    const spy = vi.spyOn(c.api, 'addDraw');
    await c.save();
    expect(spy).not.toHaveBeenCalled();
  });
});
