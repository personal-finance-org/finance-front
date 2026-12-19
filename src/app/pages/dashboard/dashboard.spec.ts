import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { provideTestBase } from '../../../testing/providers';
import { PayRecurringDialog } from '../pay-recurring-dialog/pay-recurring-dialog';
import { DashboardPage } from './dashboard';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  const open = vi.fn(() => ({ afterClosed: () => of(false) }));

  beforeEach(async () => {
    open.mockClear();
    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [...provideTestBase(), { provide: MatDialog, useValue: { open } }],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('pagar un próximo pago abre el diálogo de pago con el gasto frecuente completo', async () => {
    const http = TestBed.inject(HttpTestingController);
    const item = { _id: 'r1', name: 'Netflix', amount: 10, cardId: { _id: 'd1', name: 'Visa' } };
    const done = (fixture.componentInstance as unknown as { pay(id: string): Promise<void> }).pay('r1');
    http.expectOne((r) => r.url.endsWith('/recurring-expenses')).flush({ monthlyTotal: 10, items: [item] });
    await done;
    expect(open).toHaveBeenCalledWith(PayRecurringDialog, { data: item });
  });
});
