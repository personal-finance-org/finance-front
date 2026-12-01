import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { CategoryDialog } from './category-dialog';

describe('CategoryDialog', () => {
  let fixture: ComponentFixture<CategoryDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryDialog],
      providers: [provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
