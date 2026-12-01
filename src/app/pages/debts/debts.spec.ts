import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { DebtsPage } from './debts';

describe('DebtsPage', () => {
  let fixture: ComponentFixture<DebtsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DebtsPage],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(DebtsPage);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
