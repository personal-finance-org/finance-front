import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Account, Pocket } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

export interface PocketMoveData { pocket: Pocket; account: Account; mode: 'deposit' | 'withdraw'; }

@Component({
  selector: 'app-pocket-move-dialog',
  imports: [MoneyInput, ReactiveFormsModule, MoneyPipe, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatInput, MatIcon, TranslatePipe],
  templateUrl: './pocket-move-dialog.html',
  styleUrl: './pocket-move-dialog.scss',
})
export class PocketMoveDialog {
  protected readonly ref = inject(MatDialogRef<PocketMoveDialog, boolean>);
  protected readonly data = inject<PocketMoveData>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly saving = signal(false);
  protected readonly isDeposit = this.data.mode === 'deposit';
  /** Lo máximo que se puede mover: lo disponible en la cuenta (meter) o lo que hay en el bolsillo (sacar). */
  protected readonly max = this.isDeposit ? this.data.account.balance : this.data.pocket.balance;

  protected readonly form = this.fb.group({ amount: [null as number | null, [Validators.required, Validators.min(0.01)]], note: [''] });
  private readonly amount = toSignal(this.form.controls.amount.valueChanges, { initialValue: null as number | null });
  protected readonly tooMuch = computed(() => Number(this.amount() ?? 0) > this.max);

  protected fillAll() { this.form.controls.amount.setValue(this.max); this.form.controls.amount.markAsDirty(); }

  protected async save() {
    if (this.form.invalid || this.tooMuch()) { this.form.markAllAsTouched(); return; }
    const { amount, note } = this.form.getRawValue();
    this.saving.set(true);
    const body = { amount: Number(amount), note: note || undefined };
    const ok = await this.notify.attempt(() => (this.isDeposit ? this.api.depositPocket(this.data.pocket._id, body) : this.api.withdrawPocket(this.data.pocket._id, body)),
      this.isDeposit ? 'pocket.deposited' : 'pocket.withdrawn');
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}
