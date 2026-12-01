import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { DateField } from './date-field';

describe('DateField', () => {
  let fixture: ComponentFixture<DateField>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DateField],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(DateField);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
