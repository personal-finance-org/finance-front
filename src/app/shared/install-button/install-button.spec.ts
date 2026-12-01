import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { InstallButton } from './install-button';

describe('InstallButton', () => {
  let fixture: ComponentFixture<InstallButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstallButton],
      providers: [...provideTestBase()],
    }).compileComponents();

    fixture = TestBed.createComponent(InstallButton);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
