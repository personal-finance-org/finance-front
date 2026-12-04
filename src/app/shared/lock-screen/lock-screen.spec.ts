import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { LockScreen } from './lock-screen';

describe('LockScreen', () => {
  let fixture: ComponentFixture<LockScreen>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [LockScreen], providers: [...provideTestBase()] }).compileComponents();
    fixture = TestBed.createComponent(LockScreen);
    fixture.detectChanges();
  });

  it('no muestra nada si el bloqueo no está activo', () => {
    expect(fixture.nativeElement.querySelector('.lock')).toBeNull();
  });
});
