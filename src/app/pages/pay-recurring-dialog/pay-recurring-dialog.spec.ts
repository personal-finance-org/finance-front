import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { PayRecurringDialog } from './pay-recurring-dialog';

describe('PayRecurringDialog', () => {
  let fixture: ComponentFixture<PayRecurringDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PayRecurringDialog],
      providers: [
        provideTestDialog({
          _id: 'r1',
          name: 'Netflix',
          amount: 10,
          accountId: { _id: 'a1', name: 'Cuenta' },
        } as never),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PayRecurringDialog);

    // La cuenta de origen llega por HTTP; el selector de origen la necesita para renderizar.
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/accounts'))
      .flush({ accounts: [{ _id: 'a1', name: 'Cuenta', balance: 0, pockets: [] }] });
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/debts'))
      .flush({ items: [] });
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
