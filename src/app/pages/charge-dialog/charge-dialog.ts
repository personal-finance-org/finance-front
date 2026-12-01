import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Debt } from '../../core/models/models';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { dateToIso, todayStr } from '../../core/utils/date';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';

/** Agregar un nuevo gasto/cargo a una deuda (p. ej. otra compra con la tarjeta de crédito). */
@Component({
  selector: 'app-charge-dialog',
  imports: [DateField, MoneyInput, ReactiveFormsModule, MoneyPipe, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatPrefix, MatInput, TranslatePipe],
  templateUrl: './charge-dialog.html',
  styles: `form { display: flex; flex-direction: column; gap: 14px; } .total { margin: 0; text-align: right; }`,
})
export class ChargeDialog {
  protected readonly ref = inject(MatDialogRef<ChargeDialog, boolean>);
  protected readonly debt = inject<Debt>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    date: [todayStr()],
    note: [''],
  });
  protected readonly newBalance = signal(this.debt.currentBalance);

  constructor() {
    this.form.controls.amount.valueChanges.subscribe((v) => this.newBalance.set(this.debt.currentBalance + Number(v || 0)));
  }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { amount, date, note } = this.form.getRawValue();
    this.saving.set(true);
    const ok = await this.notify.attempt(
      () => this.api.addDebtCharge(this.debt._id, { amount: Number(amount), date: dateToIso(date), note: note.trim() || undefined }),
      'debt.chargeSaved',
    );
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}
