import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { LinePaymentDialog } from './line-payment-dialog';

const line = {
  _id: 'L', name: 'Cupo', availableCredit: 385,
  obligations: [
    { _id: 'o1', reference: '38581013615', status: 'active', currentBalance: 2_695_374, minimumPayment: 88_256, monthInterest: 75_000, monthInsurance: 7_000, interestRateAnnual: 24.89, interestDays: 45 },
    { _id: 'o2', reference: '38581014238', status: 'active', currentBalance: 262_082, minimumPayment: 8_269, monthInterest: 7_629, monthInsurance: 640, interestRateAnnual: 27.42, interestDays: 43 },
    { _id: 'o3', reference: 'pagada', status: 'paid', currentBalance: 0, minimumPayment: 100 },
  ],
};

describe('LinePaymentDialog', () => {
  let fixture: ComponentFixture<LinePaymentDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LinePaymentDialog], providers: [provideTestDialog(line as never)] }).compileComponents();
    fixture = TestBed.createComponent(LinePaymentDialog);
    fixture.detectChanges();
  });

  it('una fila por obligación activa; el capital es lo que queda de la cuota (nunca negativo)', () => {
    const c = fixture.componentInstance as any;
    expect(c.obligations.map((o: any) => o._id)).toEqual(['o1', 'o2']);
    expect(c.items.at(0).value).toMatchObject({ capital: 6_256, interest: 75_000, insurance: 7_000 });
    expect(c.items.at(1).value.capital).toBe(0); // intereses + seguro se comen la cuota
    expect(c.total()).toBe(88_256 + 8_269);
  });

  it('envía lo ajustado al extracto', async () => {
    const c = fixture.componentInstance as any;
    c.items.at(0).patchValue({ capital: 5_844, interest: 75_441, insurance: 6_971 });
    c.form.patchValue({ source: 'none' });
    const spy = vi.spyOn(c.api, 'payCreditLine').mockResolvedValue({});
    await c.save();
    expect(spy).toHaveBeenCalledWith('L', expect.objectContaining({
      items: [
        { debtId: 'o1', capital: 5_844, interest: 75_441, insurance: 6_971 },
        { debtId: 'o2', capital: 0, interest: 7_629, insurance: 640 },
      ],
    }));
  });
});
