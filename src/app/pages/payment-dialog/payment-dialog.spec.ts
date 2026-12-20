import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { PaymentDialog } from './payment-dialog';

describe('PaymentDialog', () => {
  let fixture: ComponentFixture<PaymentDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentDialog],
      providers: [
        provideTestDialog({
          _id: 'd1',
          name: 'Tarjeta',
          currentBalance: 100,
          minimumPayment: 10,
        } as never),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PaymentDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('exige elegir de dónde sale la plata (cuenta o "ninguna cuenta")', () => {
    const form = (fixture.componentInstance as any).form;
    form.controls.rows.at(0).patchValue({ amount: 10 });
    expect(form.controls.source.value).toBe('');
    expect(form.valid).toBe(false);
    form.controls.source.setValue('none');
    expect(form.valid).toBe(true);
  });

  it('no registra si no se eligió y marca el campo en rojo con asterisco', async () => {
    const c = fixture.componentInstance as any;
    c.form.controls.rows.at(0).patchValue({ amount: 10 });
    const spy = vi.spyOn(c.api, 'addDebtPayment');
    await c.save();
    fixture.detectChanges();
    expect(spy).not.toHaveBeenCalled();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-source-field .mat-form-field-invalid')).not.toBeNull();
    expect(el.querySelector('app-source-field .mat-mdc-form-field-required-marker')).not.toBeNull();
  });

  it('viene elegida la cuenta de pago habitual si tiene plata', () => {
    const c = fixture.componentInstance as any;
    c.debt.paymentAccountId = 'a1';
    c.preselect([{ _id: 'a1', balance: 500, pockets: [] }]);
    expect(c.form.controls.source.value).toBe('a:a1');
  });

  it('no la elige si la cuenta habitual no tiene plata', () => {
    const c = fixture.componentInstance as any;
    c.debt.paymentAccountId = 'a1';
    c.preselect([{ _id: 'a1', balance: 0, pockets: [] }]);
    expect(c.form.controls.source.value).toBe('');
  });

  it('préstamo con intereses del mes: envía los intereses y muestra lo que va a capital', async () => {
    const c = fixture.componentInstance as any;
    c.debt.monthInterest = 200;
    c.form.patchValue({ source: 'none', interest: 200 });
    c.rows.at(0).patchValue({ amount: 1000 });
    expect(c.showInterest()).toBe(true);
    expect(c.toCapital()).toBe(800);
    const spy = vi.spyOn(c.api, 'addDebtPayment').mockResolvedValue({});
    await c.save();
    expect(spy).toHaveBeenCalledWith('d1', expect.objectContaining({ amount: 1000, interest: 200 }));
  });

  it('no deja que los intereses superen el pago', async () => {
    const c = fixture.componentInstance as any;
    c.debt.monthInterest = 200;
    c.form.patchValue({ source: 'none', interest: 500 });
    c.rows.at(0).patchValue({ amount: 100 });
    const spy = vi.spyOn(c.api, 'addDebtPayment');
    await c.save();
    expect(spy).not.toHaveBeenCalled();
  });

  it('crédito con seguro: envía seguro e intereses y lo demás va a capital', async () => {
    const c = fixture.componentInstance as any;
    c.debt.monthInterest = 200;
    c.debt.monthInsurance = 50;
    c.form.patchValue({ source: 'none', interest: 200, insurance: 50 });
    c.rows.at(0).patchValue({ amount: 1050 });
    expect(c.showInsurance()).toBe(true);
    expect(c.toCapital()).toBe(800);
    const spy = vi.spyOn(c.api, 'addDebtPayment').mockResolvedValue({});
    await c.save();
    expect(spy).toHaveBeenCalledWith('d1', expect.objectContaining({ amount: 1050, interest: 200, insurance: 50 }));
  });
});
