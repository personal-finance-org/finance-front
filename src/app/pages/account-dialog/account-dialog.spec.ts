import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { AccountDialog } from './account-dialog';

describe('AccountDialog', () => {
  let fixture: ComponentFixture<AccountDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccountDialog],
      providers: [provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(AccountDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
