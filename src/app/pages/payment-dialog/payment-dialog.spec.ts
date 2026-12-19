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
});
