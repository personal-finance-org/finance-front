import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { dateToIso, todayStr } from '../../core/utils/date';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Account, Debt } from '../../core/models/models';
import { debtPaymentSource, parseSource } from '../../core/utils/source';
import { Notify } from '../../core/services/notify';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';
import { SourceField } from '../../shared/source-field/source-field';

/** Registrar uno o varios abonos. */
@Component({
  selector: 'app-payment-dialog',
  imports: [DateField, MoneyInput, SourceField, ReactiveFormsModule, MoneyPipe, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatIconButton, MatIcon, MatFormField, MatHint, MatLabel, MatPrefix, MatInput, TranslatePipe],
  templateUrl: './payment-dialog.html',
  styleUrl: './payment-dialog.scss',
})
export class PaymentDialog {
  protected readonly ref = inject(MatDialogRef<PaymentDialog, boolean>);
  protected readonly debt = inject<Debt>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly accounts = signal<Account[]>([]);
  protected readonly saving = signal(false);

  protected readonly rows = this.fb.array([this.row()]);
  /** Obligatorio: una cuenta, un bolsillo o, a propósito, "ninguna cuenta" (así no se registra sin movimiento por descuido). */
  protected readonly isCard = this.debt.type === 'credit_card';
  /** Tarjetas: intereses del mes (estimado, ajustable al extracto). Van incluidos en el pago y quedan como gasto. */
  protected readonly form = this.fb.group({ source: ['', Validators.required], rows: this.rows, interest: [(this.debt.monthInterest ?? 0) as number | null], insurance: [(this.debt.monthInsurance ?? 0) as number | null] });
  protected readonly total = signal(0);

  constructor() {
    this.api.accounts().then((a) => {
      this.accounts.set(a.accounts);
      this.preselect(a.accounts);
    });
    this.form.valueChanges.subscribe(() => this.total.set(this.rows.getRawValue().reduce((s, r) => s + Number(r.amount || 0), 0)));
  }

  /** Si la deuda tiene cuenta/bolsillo de pago habitual con plata, viene elegido (se puede cambiar). */
  private preselect(accounts: Account[]) {
    const value = debtPaymentSource(this.debt);
    const src = value ? parseSource(value, accounts) : null;
    if (!src || this.form.controls.source.value) return;
    const acc = accounts.find((a) => a._id === src.accountId);
    const balance = src.pocketId ? acc?.pockets.find((p) => p._id === src.pocketId)?.balance : acc?.balance;
    if (balance != null && balance > 0) this.form.patchValue({ source: value });
  }

  /** Pago del mes: en tarjetas, según sus compras (cuotas + contado); en las demás, el mínimo. */
  protected min() { return this.debt.paymentThisMonth ?? Math.min(this.debt.minimumPayment, this.debt.currentBalance); }
  /** El campo de intereses solo aplica a un pago (no a varios a la vez). */
  protected showInterest() { return this.rows.length === 1 && ((this.debt.monthInterest ?? 0) > 0 || Number(this.form.controls.interest.value || 0) > 0); }
  /** Pagar todo: en tarjetas, el pago total del extracto (saldo + intereses); en préstamos, saldo + intereses del mes. */
  protected payAllAmount() { return this.debt.statement?.total ?? Math.round((this.debt.currentBalance + (this.debt.monthInterest ?? 0) + (this.debt.monthInsurance ?? 0)) * 100) / 100; }
  /** Créditos con seguro: el seguro del mes va dentro del abono (no baja la deuda). */
  protected showInsurance() { return !this.isCard && this.rows.length === 1 && ((this.debt.monthInsurance ?? 0) > 0 || Number(this.form.controls.insurance.value || 0) > 0); }
  /** Préstamos: lo que va a capital del primer abono (el resto son intereses). */
  protected toCapital() {
    const ins = this.showInsurance() ? Number(this.form.controls.insurance.value || 0) : 0;
    const int = this.showInterest() ? Number(this.form.controls.interest.value || 0) : 0;
    return Math.max(0, Number(this.rows.at(0).value.amount || 0) - int - ins);
  }
  private row(amount: number | null = null) { return this.fb.group({ amount: [amount as number | null, [Validators.required, Validators.min(0.01)]], date: [todayStr()] }); }
  protected add() { this.rows.push(this.row()); }
  protected fill(v: number) { this.rows.at(0).patchValue({ amount: v }); }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { source, rows, interest, insurance } = this.form.getRawValue();
    const src = parseSource(source, this.accounts());
    const payments: object[] = rows.map((r) => ({ amount: Number(r.amount), date: dateToIso(r.date), accountId: src?.accountId, pocketId: src?.pocketId }));
    const int = this.showInterest() ? Number(interest || 0) : 0;
    const ins = this.showInsurance() ? Number(insurance || 0) : 0;
    if (int + ins > 0) {
      if (int + ins > Number(rows[0].amount || 0)) { this.notify.info('debt.interestExceeds'); return; }
      payments[0] = { ...payments[0], ...(int > 0 ? { interest: int } : {}), ...(ins > 0 ? { insurance: ins } : {}) };
    }
    this.saving.set(true);
    const ok = await this.notify.attempt(() => (payments.length === 1 ? this.api.addDebtPayment(this.debt._id, payments[0]) : this.api.addDebtPayments(this.debt._id, payments)),
      payments.length === 1 ? 'debt.paymentSaved' : 'debt.paymentsSaved', { count: payments.length });
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}

/** Abre el diálogo de pago con el mínimo del mes ya cargado (si la deuda tiene); el usuario puede cambiar el valor. */
export function openPay(dialog: MatDialog, d: Debt) {
  const ref = dialog.open(PaymentDialog, { data: d });
  const month = d.paymentThisMonth ?? Math.min(d.minimumPayment, d.currentBalance);
  if (month > 0) ref.componentInstance['fill'](month);
  return ref.afterClosed();
}
