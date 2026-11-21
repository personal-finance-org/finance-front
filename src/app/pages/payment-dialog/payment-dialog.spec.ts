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
});
