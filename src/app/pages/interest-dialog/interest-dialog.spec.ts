import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { InterestDialog } from './interest-dialog';

describe('InterestDialog', () => {
  let fixture: ComponentFixture<InterestDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InterestDialog],
      providers: [provideTestDialog({ _id: 'd1', name: 'Visa', monthInterest: 38200 } as never)],
    }).compileComponents();
    fixture = TestBed.createComponent(InterestDialog);
    fixture.detectChanges();
  });

  it('viene con el estimado del mes y registra el valor ajustado', async () => {
    const c = fixture.componentInstance as any;
    expect(c.form.controls.amount.value).toBe(38200);
    const spy = vi.spyOn(c.api, 'addDebtInterest').mockResolvedValue({});
    c.form.patchValue({ amount: 37950 });
    await c.save();
    expect(spy).toHaveBeenCalledWith('d1', expect.objectContaining({ amount: 37950 }));
  });
});
