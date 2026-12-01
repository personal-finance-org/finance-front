import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { InstallDialog } from './install-dialog';

describe('InstallDialog', () => {
  let fixture: ComponentFixture<InstallDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstallDialog],
      providers: [...provideTestDialog()],
    }).compileComponents();

    fixture = TestBed.createComponent(InstallDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
