import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { ForecastPage } from './forecast';

describe('ForecastPage', () => {
  let fixture: ComponentFixture<ForecastPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForecastPage],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(ForecastPage);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
