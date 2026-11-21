import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { RecurringDialog } from './recurring-dialog';

describe('RecurringDialog', () => {
  let fixture: ComponentFixture<RecurringDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecurringDialog],
      providers: [provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecurringDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
