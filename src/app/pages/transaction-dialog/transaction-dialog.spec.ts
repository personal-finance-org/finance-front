import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { TransactionDialog } from './transaction-dialog';

describe('TransactionDialog', () => {
  let fixture: ComponentFixture<TransactionDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionDialog],
      providers: [provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
