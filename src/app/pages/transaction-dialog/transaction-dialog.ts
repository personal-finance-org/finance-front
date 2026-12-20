import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { dateToIso, toDateInput, todayStr } from '../../core/utils/date';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Account, Category, Debt, Transaction, TxType } from '../../core/models/models';
import { accountSource, cardIdOf, cardSource, parseSource, pocketSource } from '../../core/utils/source';
import { usableCards } from '../../core/utils/credit';
import { installmentSummary, MAX_INSTALLMENTS } from '../../core/utils/installments';
import { Notify } from '../../core/services/notify';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';
import { SourceField } from '../../shared/source-field/source-field';

/** Crear o editar un movimiento. En edición solo se permiten campos que no alteran saldos. */
@Component({
  selector: 'app-transaction-dialog',
  imports: [DateField, MoneyInput, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatButtonToggleGroup, MatButtonToggle, MatFormField, MatLabel, MatError, MatHint, MatPrefix, MatSuffix, MatSlideToggle, MatInput, MatSelect, MatOption, MoneyPipe, TranslatePipe],
  templateUrl: './transaction-dialog.html',
  styleUrl: './transaction-dialog.scss',
})
export class TransactionDialog {
  protected readonly ref = inject(MatDialogRef<TransactionDialog, boolean>);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly data = inject<Transaction | null>(MAT_DIALOG_DATA, { optional: true });
  protected readonly editing = !!this.data;

  protected readonly accounts = signal<Account[]>([]);
  /** Tarjetas de crédito: se pueden usar para pagar gastos. */
  protected readonly cards = signal<Debt[]>([]);
  /** Al editar un pago a tarjeta (transferencia cuenta → tarjeta): nombre de la tarjeta destino. */
  protected readonly paidCard = this.data?.type === 'transfer' && !this.data.toAccountId ? (this.data.debtId?.name ?? '') : null;
  private readonly allCategories = signal<Category[]>([]);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    type: [(this.data?.type ?? 'expense') as TxType],
    amount: [this.data?.amount ?? (null as number | null), [Validators.required, Validators.min(0.01)]],
    source: [this.data ? this.sourceOf(this.data) : '', Validators.required],
    toAccountId: [this.data?.toAccountId?._id ?? ''],
    categoryId: [this.data?.categoryId?._id ?? ''],
    date: [this.data ? toDateInput(this.data.date) : todayStr(), Validators.required],
    description: [this.data?.description ?? ''],
    tags: [this.data?.tags.join(', ') ?? ''],
    notes: [this.data?.notes ?? ''],
    /** Compras con tarjeta: cuotas (1 = contado), con o sin interés y tasa EA (vacía = la de la tarjeta). */
    installments: [this.data?.installments ?? 1, [Validators.min(1), Validators.max(MAX_INSTALLMENTS)]],
    installmentInterest: [this.data?.installmentInterest ?? true],
    installmentRateEA: [this.data?.installmentRateEA ?? (null as number | null)],
  });
  protected readonly maxInstallments = MAX_INSTALLMENTS;

  protected readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  private readonly source = toSignal(this.form.controls.source.valueChanges, { initialValue: this.form.controls.source.value });
  /** Origen elegido: cuenta y, si se paga desde un bolsillo, el bolsillo. */
  private readonly src = computed(() => parseSource(this.source(), this.accounts()));
  protected readonly selectedAccount = computed(() => this.accounts().find((a) => a._id === this.src()?.accountId));
  protected readonly selectedPocket = computed(() => this.selectedAccount()?.pockets.find((p) => p._id === this.src()?.pocketId));
  /** Tarjeta de crédito elegida como origen (solo gastos). */
  protected readonly selectedCard = computed(() => {
    const id = cardIdOf(this.source());
    return id ? this.cards().find((c) => c._id === id) : undefined;
  });
  /** Plata que se puede usar desde el origen elegido (bolsillo, disponible de la cuenta o cupo de la tarjeta). */
  protected readonly available = computed(() => {
    const card = this.selectedCard();
    if (card) return card.availableCredit;
    return this.selectedPocket()?.balance ?? this.selectedAccount()?.balance ?? null;
  });
  private readonly amount = toSignal(this.form.controls.amount.valueChanges, { initialValue: this.form.controls.amount.value });
  /** Gasto o transferencia: la plata sale del origen. */
  protected readonly isOutflow = computed(() => this.type() !== 'income');
  /** Motivo (clave de traducción) por el que no se puede registrar, o null. Nunca se gasta de un origen en 0. */
  protected readonly blockReason = computed(() => {
    const card = this.selectedCard();
    if (card && !this.editing && card.availableCredit !== null) {
      if (card.availableCredit <= 0) return 'tx.noCredit';
      if (Number(this.amount() ?? 0) > card.availableCredit) return 'tx.exceedsCredit';
      return null;
    }
    const a = this.selectedAccount();
    if (this.editing || !a || !this.isOutflow()) return null;
    const p = this.selectedPocket();
    const bal = p ? p.balance : a.balance;
    if (bal <= 0) return p ? 'tx.noBalancePocket' : 'tx.noBalance';
    if ((p || !a.allowNegative) && Number(this.amount() ?? 0) > bal) return 'tx.exceedsBalance';
    return null;
  });
  private readonly installmentsV = toSignal(this.form.controls.installments.valueChanges, { initialValue: this.form.controls.installments.value });
  private readonly interestV = toSignal(this.form.controls.installmentInterest.valueChanges, { initialValue: this.form.controls.installmentInterest.value });
  private readonly rateV = toSignal(this.form.controls.installmentRateEA.valueChanges, { initialValue: this.form.controls.installmentRateEA.value });
  /** Cuotas solo en gastos pagados con tarjeta de crédito. */
  protected readonly showInstallments = computed(() => this.type() === 'expense' && !!this.selectedCard());
  protected readonly installmentsN = computed(() => Math.min(MAX_INSTALLMENTS, Math.max(1, Math.round(Number(this.installmentsV()) || 1))));
  protected readonly withInterest = computed(() => this.installmentsN() > 1 && !!this.interestV());
  /** Tasa usada: la escrita o, si está vacía, la de la tarjeta. */
  protected readonly rateEA = computed(() => {
    const v = this.rateV();
    return v !== null && v !== undefined && String(v) !== '' ? Number(v) : (this.selectedCard()?.interestRateAnnual ?? 0);
  });
  /** Vista previa del plan: cuánto se paga por mes y cuánto cuesta diferir. */
  protected readonly plan = computed(() => {
    const amount = Number(this.amount() ?? 0);
    if (!this.showInstallments() || this.installmentsN() < 2 || amount <= 0) return null;
    return installmentSummary({ amount, installments: this.installmentsN(), withInterest: this.withInterest(), rateEA: this.rateEA() });
  });
  protected readonly categories = computed(() => this.allCategories().filter((c) => c.type === this.type()));
  protected readonly destinations = computed(() => this.accounts().filter((a) => a._id !== this.src()?.accountId));

  constructor() {
    if (this.editing) {
      // En edición no se puede cambiar tipo, monto ni cuentas (se deshabilitan desde el form, no con [disabled] en la plantilla).
      for (const c of [this.form.controls.type, this.form.controls.amount, this.form.controls.source, this.form.controls.toAccountId]) c.disable({ emitEvent: false });
    }
    this.setRequired();
    this.form.controls.type.valueChanges.subscribe(() => {
      this.form.patchValue({ categoryId: '', toAccountId: '' });
      this.setRequired();
      if (this.editing) return;
      // Un bolsillo solo sirve para gastos: al cambiar de tipo se usa su cuenta.
      const cur = this.src();
      if (cur?.pocketId && this.type() !== 'expense') this.form.patchValue({ source: accountSource(cur.accountId) });
      // La tarjeta de crédito también: al cambiar a ingreso o transferencia se usa la cuenta por defecto.
      if (this.selectedCard() && this.type() !== 'expense') this.form.patchValue({ source: this.defaultAccount() });
      // Si el origen no tiene saldo y la plata sale de él, cambia a uno con saldo (si hay).
      const sel = this.selectedPocket() ?? this.selectedAccount();
      if (this.isOutflow() && sel && sel.balance <= 0) {
        const withFunds = this.accounts().find((x) => x.balance > 0);
        if (withFunds) this.form.patchValue({ source: accountSource(withFunds._id) });
      }
    });
    Promise.all([this.api.accounts(), this.api.categories(), this.api.debts()]).then(([a, c, d]) => {
      this.accounts.set(a.accounts);
      this.allCategories.set(c);
      this.cards.set(usableCards(d.items));
      if (!this.editing && !this.form.controls.source.value && a.accounts[0]) this.form.patchValue({ source: this.defaultAccount() });
    });
  }

  /** Campos del plan de cuotas para la API (solo compras con tarjeta). */
  private planBody() {
    const n = this.installmentsN();
    if (n < 2) return { installments: 1 };
    const rate = this.rateV();
    const custom = rate !== null && rate !== undefined && String(rate) !== '';
    return { installments: n, installmentInterest: this.withInterest(), ...(this.withInterest() && custom ? { installmentRateEA: Number(rate) } : {}) };
  }

  /** Una cuenta de uso diario (banco, efectivo o billetera) con saldo. */
  private defaultAccount() {
    const accs = this.accounts();
    const daily = accs.find((x) => ['bank', 'cash', 'wallet'].includes(x.type) && x.balance > 0)
      ?? accs.find((x) => x.balance > 0) ?? accs.find((x) => ['bank', 'cash', 'wallet'].includes(x.type)) ?? accs[0];
    return daily ? accountSource(daily._id) : '';
  }

  private sourceOf(t: Transaction) {
    if (t.cardId) return cardSource(t.cardId._id);
    if (t.pocketId) return pocketSource(t.pocketId._id);
    return t.accountId ? accountSource(t.accountId._id) : '';
  }

  /** Categoría obligatoria en ingresos y gastos; bolsillo destino obligatorio en transferencias. */
  private setRequired() {
    const transfer = this.form.controls.type.value === 'transfer';
    this.form.controls.categoryId.setValidators(transfer ? [] : [Validators.required]);
    this.form.controls.toAccountId.setValidators(transfer && this.paidCard === null ? [Validators.required] : []);
    this.form.controls.categoryId.updateValueAndValidity({ emitEvent: false });
    this.form.controls.toAccountId.updateValueAndValidity({ emitEvent: false });
  }

  protected async save() {
    const v = this.form.getRawValue();
    this.form.markAllAsTouched();
    if (this.form.invalid || this.blockReason()) return;
    const tags = v.tags.split(',').map((t) => t.trim()).filter(Boolean);
    this.saving.set(true);
    const ok = await this.notify.attempt(() => {
      const common = { date: dateToIso(v.date), description: v.description || undefined, notes: v.notes || undefined, tags };
      if (this.data) return this.api.updateTransaction(this.data._id, { ...common, categoryId: v.categoryId || undefined, description: v.description, ...(this.data.cardId ? this.planBody() : {}) });
      const card = this.selectedCard();
      const src = this.src();
      const from = card ? { cardId: card._id } : { accountId: src!.accountId, ...(src!.pocketId ? { pocketId: src!.pocketId } : {}) };
      return this.api.createTransaction({
        ...common, type: v.type, amount: Number(v.amount), ...from, ...(card ? this.planBody() : {}),
        ...(v.type === 'transfer' ? { toAccountId: v.toAccountId } : { categoryId: v.categoryId }),
      });
    }, this.editing ? 'tx.updated' : 'tx.saved');
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}
