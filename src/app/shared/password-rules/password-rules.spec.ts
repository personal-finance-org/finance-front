import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { PasswordRules } from './password-rules';

describe('PasswordRules', () => {
  let fixture: ComponentFixture<PasswordRules>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PasswordRules],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(PasswordRules);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
