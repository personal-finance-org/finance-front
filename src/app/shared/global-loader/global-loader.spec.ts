import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { GlobalLoader } from './global-loader';

describe('GlobalLoader', () => {
  let fixture: ComponentFixture<GlobalLoader>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobalLoader],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalLoader);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
