import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTestDialog } from '../../../testing/providers';
import { PocketMoveDialog } from './pocket-move-dialog';

describe('PocketMoveDialog', () => {
  let fixture: ComponentFixture<PocketMoveDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PocketMoveDialog],
      providers: [
        provideTestDialog({
          mode: 'deposit',
          pocket: { _id: 'p1', name: 'Viaje', balance: 0 },
          account: { _id: 'a1', name: 'Cuenta', balance: 0 },
        } as never),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PocketMoveDialog);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
