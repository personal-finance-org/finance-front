import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { Donut } from './donut';

describe('Donut', () => {
  let fixture: ComponentFixture<Donut>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Donut],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(Donut);
    fixture.componentRef.setInput('slices', [
      { label: 'Comida', value: 60 },
      { label: 'Casa', value: 40 },
    ]);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
