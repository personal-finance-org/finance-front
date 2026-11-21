import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { RecurringPage } from './recurring';

describe('RecurringPage', () => {
  let fixture: ComponentFixture<RecurringPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecurringPage],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecurringPage);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
