import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Pocket, PocketMovement } from '../../core/models/models';

@Component({
  selector: 'app-pocket-history-dialog',
  imports: [LocalDatePipe, MoneyPipe, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatIcon, TranslatePipe],
  templateUrl: './pocket-history-dialog.html',
  styleUrl: './pocket-history-dialog.scss',
})
export class PocketHistoryDialog {
  protected readonly ref = inject(MatDialogRef<PocketHistoryDialog>);
  protected readonly pocket = inject<Pocket>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  protected readonly items = signal<PocketMovement[]>([]);
  /** Sale plata del bolsillo (sacarla o pagar un gasto con ella). */
  protected isOut(m: PocketMovement) { return m.type === 'withdraw' || m.type === 'spend'; }
  constructor() { this.api.pocketMovements(this.pocket._id).then((r) => this.items.set(r.data)); }
}
