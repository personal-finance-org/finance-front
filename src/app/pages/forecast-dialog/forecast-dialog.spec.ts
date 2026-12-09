import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { ForecastDialog } from './forecast-dialog';

describe('ForecastDialog', () => {
  let fixture: ComponentFixture<ForecastDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForecastDialog],
      providers: [...provideTestDialog({ month: '2026-12' })],
    }).compileComponents();

    fixture = TestBed.createComponent(ForecastDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
