import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { Bars } from './bars';

describe('Bars', () => {
  let fixture: ComponentFixture<Bars>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Bars],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(Bars);
    fixture.componentRef.setInput('points', [{ label: 'Ene', income: 100, expense: 40 }]);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
