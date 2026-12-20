import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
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
import { fixedPayment } from '../../core/utils/amortization';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { debtPaymentSource, NO_SOURCE, parseSource } from '../../core/utils/source';
import { SourceField } from '../../shared/source-field/source-field';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

@Component({
  selector: 'app-debt-dialog',
  imports: [MoneyInput, MoneyPipe, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatSuffix, MatInput, MatSelect, MatOption, TranslatePipe],
  templateUrl: './debt-dialog.html',
  styleUrl: './debt-dialog.scss',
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
    /** Solo tarjetas: día de corte del extracto (vacío = mes calendario). */
    statementDay: [this.data?.statementDay ?? (null as number | null)],
    /** Solo tarjetas: cuota de manejo mensual. */
    handlingFee: [this.data?.handlingFee ?? (null as number | null)],
    /** Solo tarjetas de crédito. Vacío = sin cupo definido. */
    creditLimit: [this.data?.creditLimit ?? (null as number | null)],
    interestRateAnnual: [this.data?.interestRateAnnual ?? 0],
    /** Créditos: plazo en meses (al editar, los que faltan) para calcular la cuota fija. */
    /** Créditos: seguro fijo mensual que el banco cobra con la cuota. */
    insuranceMonthly: [this.data?.insuranceMonthly ?? (null as number | null)],
    /** Créditos y cupos: seguro variable, % mensual del saldo. */
    insuranceRate: [this.data?.insuranceRate ?? (null as number | null)],
    termMonths: [(this.data?.estimatedMonthsToPayoff || null) as number | null, [Validators.min(1), Validators.max(600)]],
    notes: [this.data?.notes ?? ''],
    /** Cuenta o bolsillo con que se paga normalmente (opcional): viene elegido al abonar. */
    paySource: [this.data ? debtPaymentSource(this.data) || NO_SOURCE : NO_SOURCE],
  });
  protected readonly accounts = signal<Account[]>([]);

  private readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  /** Una tarjeta de crédito tiene cupo y puede empezar sin deuda: se pide "lo que debes hoy" en vez del valor original. */
  protected readonly isCard = computed(() => this.type() === 'credit_card');
  /** Cupo rotativo: solo cupo, día de pago y seguro por defecto; su saldo sale de las obligaciones. */
  protected readonly isLine = computed(() => this.type() === 'credit_line');

  private readonly v = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  /**
   * Cuota fija calculada con la tasa (EA) y el plazo. Al crear, con el valor original y el plazo total (la cuota la
   * fija el banco al desembolsar, aunque hoy se deba menos); al editar, con el saldo actual y los meses que faltan.
   */
  protected readonly suggestedPayment = computed(() => {
    if (this.isCard() || this.isLine()) return null;
    const v = this.v();
    const base = this.data ? this.data.currentBalance : Number(v.originalAmount || 0);
    const pay = fixedPayment(base, Number(v.interestRateAnnual || 0), Number(v.termMonths || 0));
    // la cuota del banco incluye el seguro fijo
    return pay === null ? null : pay + Math.round(Number(v.insuranceMonthly || 0));
  });
  /** La cuota la escribió la persona (o ya existía al editar): no se reemplaza sola con el cálculo. */
  protected readonly manualPayment = signal(!!this.data && (this.data.minimumPayment ?? 0) > 0);
  private autoSetting = false;

  constructor() {
    // Mientras la cuota no sea manual, sigue al cálculo.
    effect(() => {
      const pay = this.suggestedPayment();
      if (pay === null || untracked(() => this.manualPayment())) return;
      this.autoSetting = true;
      this.form.controls.minimumPayment.setValue(pay);
      this.autoSetting = false;
    });
    this.form.controls.minimumPayment.valueChanges.subscribe(() => { if (!this.autoSetting) this.manualPayment.set(true); });
    this.form.controls.type.valueChanges.subscribe(() => this.setRequired());
    this.setRequired();
    this.api.accounts().then((a) => this.accounts.set(a.accounts));
  }

  /** Volver a la cuota calculada (y que siga al cálculo). */
  protected useSuggested() {
    const pay = this.suggestedPayment();
    if (pay === null) return;
    this.autoSetting = true;
    this.form.controls.minimumPayment.setValue(pay);
    this.autoSetting = false;
    this.manualPayment.set(false);
  }

  private setRequired() {
    const c = this.form.controls;
    c.originalAmount.setValidators(this.data || this.isCard() || this.isLine() ? [] : [Validators.required, Validators.min(0.01)]);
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
    const line = this.isLine();
    if (line) {
      // cupo rotativo: su saldo, tasa y cuota salen de las obligaciones
      const body = {
        name: v.name, creditor: v.creditor, reference: v.reference || undefined, type: v.type, notes: v.notes || undefined,
        paymentDueDay: v.paymentDueDay ? Number(v.paymentDueDay) : undefined,
        creditLimit: v.creditLimit ? Number(v.creditLimit) : null,
        insuranceRate: v.insuranceRate ? Number(v.insuranceRate) : this.data ? null : undefined,
        ...this.paymentFields(v.paySource),
      };
      const ok = await this.notify.attempt(() => (this.data ? this.api.updateDebt(this.data._id, body) : this.api.createDebt({ ...body, originalAmount: 0 })), this.data ? 'debt.updated' : 'debt.created');
      if (ok) this.ref.close(true);
      return;
    }
    const common = {
      name: v.name, creditor: v.creditor, reference: v.reference || undefined, type: v.type, notes: v.notes || undefined,
      minimumPayment: Number(v.minimumPayment || 0), interestRateAnnual: Number(v.interestRateAnnual || 0),
      paymentDueDay: v.paymentDueDay ? Number(v.paymentDueDay) : undefined,
      ...(card ? { creditLimit: v.creditLimit ? Number(v.creditLimit) : null, statementDay: v.statementDay ? Number(v.statementDay) : this.data ? null : undefined, handlingFee: v.handlingFee ? Number(v.handlingFee) : this.data ? null : undefined } : {}),
      ...this.paymentFields(v.paySource),
      ...(card ? {} : { insuranceMonthly: v.insuranceMonthly ? Number(v.insuranceMonthly) : this.data ? null : undefined, insuranceRate: v.insuranceRate ? Number(v.insuranceRate) : this.data ? null : undefined }),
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
