import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { DEBT_TYPES } from '../../core/utils/constants';
import { Account, Debt, DebtType } from '../../core/models/models';
import { debtPaymentSource, NO_SOURCE, parseSource } from '../../core/utils/source';
import { SourceField } from '../../shared/source-field/source-field';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

@Component({
  selector: 'app-debt-dialog',
  imports: [MoneyInput, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatSuffix, MatInput, MatSelect, MatOption, TranslatePipe],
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
    /** Solo tarjetas de crédito. Vacío = sin cupo definido. */
    creditLimit: [this.data?.creditLimit ?? (null as number | null)],
    interestRateAnnual: [this.data?.interestRateAnnual ?? 0],
    notes: [this.data?.notes ?? ''],
    /** Cuenta o bolsillo con que se paga normalmente (opcional): viene elegido al abonar. */
    paySource: [this.data ? debtPaymentSource(this.data) || NO_SOURCE : NO_SOURCE],
  });
  protected readonly accounts = signal<Account[]>([]);

  private readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  /** Una tarjeta de crédito tiene cupo y puede empezar sin deuda: se pide "lo que debes hoy" en vez del valor original. */
  protected readonly isCard = computed(() => this.type() === 'credit_card');

  constructor() {
    this.form.controls.type.valueChanges.subscribe(() => this.setRequired());
    this.setRequired();
    this.api.accounts().then((a) => this.accounts.set(a.accounts));
  }

  private setRequired() {
    const c = this.form.controls;
    c.originalAmount.setValidators(this.data || this.isCard() ? [] : [Validators.required, Validators.min(0.01)]);
    c.originalAmount.updateValueAndValidity({ emitEvent: false });
  }

  /** null quita la cuenta habitual (al editar); al crear se omite. */
  private paymentFields(value: string) {
    const src = value && value !== NO_SOURCE ? parseSource(value, this.accounts()) : null;
    if (src) return { paymentAccountId: src.accountId, paymentPocketId: src.pocketId ?? null };
    return this.data ? { paymentAccountId: null, paymentPocketId: null } : {};
  }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const card = this.isCard();
    const common = {
      name: v.name, creditor: v.creditor, reference: v.reference || undefined, type: v.type, notes: v.notes || undefined,
      minimumPayment: Number(v.minimumPayment || 0), interestRateAnnual: Number(v.interestRateAnnual || 0),
      paymentDueDay: v.paymentDueDay ? Number(v.paymentDueDay) : undefined,
      ...(card ? { creditLimit: v.creditLimit ? Number(v.creditLimit) : null } : {}),
      ...this.paymentFields(v.paySource),
    };
    const owed = Number(v.currentBalance || 0);
    const ok = await this.notify.attempt(() => this.data
      ? this.api.updateDebt(this.data._id, common)
      : card
        ? this.api.createDebt({ ...common, originalAmount: owed, currentBalance: owed })
        : this.api.createDebt({ ...common, originalAmount: Number(v.originalAmount), currentBalance: v.currentBalance != null ? Number(v.currentBalance) : undefined }),
    this.data ? 'debt.updated' : 'debt.created');
    if (ok) this.ref.close(true);
  }
}
