import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { PocketDialog } from './pocket-dialog';

describe('PocketDialog', () => {
  let fixture: ComponentFixture<PocketDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PocketDialog],
      providers: [provideTestDialog({ accounts: [] } as never)],
    }).compileComponents();

    fixture = TestBed.createComponent(PocketDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
