import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Category, Debt } from '../../core/models/models';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { dateToIso, todayStr } from '../../core/utils/date';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';

/** Agregar un nuevo gasto/cargo a una deuda (p. ej. otra compra con la tarjeta de crédito). */
@Component({
  selector: 'app-charge-dialog',
  imports: [DateField, MoneyInput, ReactiveFormsModule, MoneyPipe, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatInput, MatSelect, MatOption, TranslatePipe],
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
    categoryId: [''],
  });
  protected readonly newBalance = signal(this.debt.currentBalance);
  /** En tarjetas de crédito el cargo es una compra: queda como gasto con categoría y descuenta del cupo. */
  protected readonly isCard = this.debt.type === 'credit_card';
  protected readonly categories = signal<Category[]>([]);
  /** Cupo que queda después del cargo (null = tarjeta sin cupo definido). */
  protected readonly newAvailable = signal(this.debt.availableCredit);

  constructor() {
    this.form.controls.amount.valueChanges.subscribe((v) => {
      this.newBalance.set(this.debt.currentBalance + Number(v || 0));
      if (this.debt.availableCredit !== null) this.newAvailable.set(this.debt.availableCredit - Number(v || 0));
    });
    if (this.isCard) this.api.categories().then((c) => this.categories.set(c.filter((x) => x.type === 'expense')));
  }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { amount, date, note, categoryId } = this.form.getRawValue();
    if (this.newAvailable() !== null && this.newAvailable()! < 0) return;
    this.saving.set(true);
    const ok = await this.notify.attempt(
      () => this.api.addDebtCharge(this.debt._id, {
        amount: Number(amount), date: dateToIso(date), note: note.trim() || undefined,
        ...(this.isCard && categoryId ? { categoryId } : {}),
      }),
      'debt.chargeSaved',
    );
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}
