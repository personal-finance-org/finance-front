import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { DebtDetailPage } from './debt-detail';

describe('DebtDetailPage', () => {
  let fixture: ComponentFixture<DebtDetailPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DebtDetailPage],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(DebtDetailPage);
    fixture.componentRef.setInput('id', 'd1');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
