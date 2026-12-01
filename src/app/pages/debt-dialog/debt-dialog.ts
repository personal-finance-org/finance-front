import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { DEBT_TYPES } from '../../core/utils/constants';
import { Debt, DebtType } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

@Component({
  selector: 'app-debt-dialog',
  imports: [MoneyInput, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatSuffix, MatInput, MatSelect, MatOption, TranslatePipe],
  templateUrl: './debt-dialog.html',
})
export class DebtDialog {
  protected readonly ref = inject(MatDialogRef<DebtDialog, boolean>);
  protected readonly data = inject<Debt | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly types = DEBT_TYPES;
  protected readonly form = this.fb.group({
    name: [this.data?.name ?? '', Validators.required],
    creditor: [this.data?.creditor ?? '', Validators.required],
    reference: [this.data?.reference ?? ''],
    type: [(this.data?.type ?? 'credit_card') as DebtType],
    originalAmount: [null as number | null, this.data ? [] : [Validators.required, Validators.min(0.01)]],
    currentBalance: [null as number | null],
    minimumPayment: [(this.data?.minimumPayment ?? 0) as number | null],
    paymentDueDay: [this.data?.paymentDueDay ?? (null as number | null)],
    interestRateAnnual: [this.data?.interestRateAnnual ?? 0],
    notes: [this.data?.notes ?? ''],
  });

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const common = {
      name: v.name, creditor: v.creditor, reference: v.reference || undefined, type: v.type, notes: v.notes || undefined,
      minimumPayment: Number(v.minimumPayment || 0), interestRateAnnual: Number(v.interestRateAnnual || 0),
      paymentDueDay: v.paymentDueDay ? Number(v.paymentDueDay) : undefined,
    };
    const ok = await this.notify.attempt(() => this.data
      ? this.api.updateDebt(this.data._id, common)
      : this.api.createDebt({ ...common, originalAmount: Number(v.originalAmount), currentBalance: v.currentBalance != null ? Number(v.currentBalance) : undefined }),
    this.data ? 'debt.updated' : 'debt.created');
    if (ok) this.ref.close(true);
  }
}
