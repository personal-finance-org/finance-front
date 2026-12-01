import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { PocketHistoryDialog } from './pocket-history-dialog';

describe('PocketHistoryDialog', () => {
  let fixture: ComponentFixture<PocketHistoryDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PocketHistoryDialog],
      providers: [provideTestDialog({ _id: 'p1', name: 'Viaje', balance: 0 } as never)],
    }).compileComponents();

    fixture = TestBed.createComponent(PocketHistoryDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
