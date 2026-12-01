import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { SourceField } from './source-field';

describe('SourceField', () => {
  let fixture: ComponentFixture<SourceField>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SourceField],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(SourceField);
    fixture.componentRef.setInput('accounts', []);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
