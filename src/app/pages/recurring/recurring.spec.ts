import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { RecurringPage } from './recurring';
import { Recurring } from '../../core/models/models';

describe('RecurringPage', () => {
  let fixture: ComponentFixture<RecurringPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecurringPage],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecurringPage);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('agrupa por categoría solo los pagos activos, en valor mensual, y filtra al elegir una', () => {
    const page = fixture.componentInstance as any;
    const cat = (id: string, name: string) => ({ _id: id, name });
    const rec = (id: string, amount: number, frequency: string, c: object, active = true) =>
      ({ _id: id, name: id, amount, frequency, active, categoryId: c }) as unknown as Recurring;
    const serv = cat('s', 'Servicios'), subs = cat('u', 'Suscripciones'), auto = cat('t', 'Transporte'), gym = cat('g', 'Salud');
    page.items.set([
      rec('luz', 180000, 'monthly', serv), rec('internet', 90000, 'monthly', serv),
      rec('netflix', 60000, 'monthly', subs), rec('seguro', 1200000, 'yearly', auto),
      rec('gym', 120000, 'monthly', gym, false),
    ]);
    page.budgets.set({ s: 480000 });

    const rows = page.byCategory();
    expect(rows.map((r: any) => [r.name, r.count, r.monthly])).toEqual([
      ['Servicios', 2, 270000], ['Transporte', 1, 100000], ['Suscripciones', 1, 60000],
    ]);
    expect(rows[0].percent).toBe(56);
    expect(rows[1].budget).toBeUndefined();

    page.pick('s');
    expect(page.shown().map((r: Recurring) => r._id)).toEqual(['luz', 'internet']);
    page.pick('s');
    expect(page.shown()).toHaveLength(5);
  });
});
