import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { AccountsPage } from './accounts';

describe('AccountsPage', () => {
  let fixture: ComponentFixture<AccountsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccountsPage],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(AccountsPage);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
