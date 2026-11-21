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
});
