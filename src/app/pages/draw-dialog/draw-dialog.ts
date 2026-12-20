import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Account, Debt } from '../../core/models/models';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { fixedPayment } from '../../core/utils/amortization';
import { dateToIso, todayStr } from '../../core/utils/date';
import { NO_SOURCE, parseSource } from '../../core/utils/source';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';
import { SourceField } from '../../shared/source-field/source-field';

/**
 * Cupo rotativo: un desembolso nuevo (respeta el cupo; la plata puede entrar a una cuenta) o una obligación que ya
 * existía, tal como sale en el extracto (lo que se debe hoy y la fecha del último pago).
 */
@Component({
  selector: 'app-draw-dialog',
  imports: [DateField, MoneyInput, MoneyPipe, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatButtonToggleGroup, MatButtonToggle, MatFormField, MatLabel, MatHint, MatPrefix, MatSuffix, MatInput, TranslatePipe],
  templateUrl: './draw-dialog.html',
  styleUrl: './draw-dialog.scss',
})
export class DrawDialog {
  protected readonly ref = inject(MatDialogRef<DrawDialog, boolean>);
  protected readonly line = inject<Debt>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  protected readonly accounts = signal<Account[]>([]);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    mode: ['existing' as 'existing' | 'new'],
    reference: [''],
    date: [todayStr(), Validators.required],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    interestRateAnnual: [null as number | null, [Validators.required, Validators.min(0)]],
    installments: [null as number | null, [Validators.min(1), Validators.max(600)]],
    minimumPayment: [null as number | null],
    insuranceRate: [this.line.insuranceRate ?? (null as number | null)],
    currentBalance: [null as number | null],
    lastPaymentDate: [''],
    destination: [NO_SOURCE],
  });
  private readonly v = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly isNew = computed(() => this.v().mode === 'new');
  /** Cupo que queda para un desembolso nuevo. */
  protected readonly available = computed(() => this.line.availableCredit);
  protected readonly exceeds = computed(() => this.isNew() && this.available() !== null && Number(this.v().amount || 0) > this.available()!);
  /** Cuota calculada con valor, tasa y plazo (se puede escribir otra: la del extracto). */
  protected readonly suggested = computed(() => {
    const v = this.v();
    return Number(v.installments) >= 1 && Number(v.amount) > 0 ? fixedPayment(Number(v.amount), Number(v.interestRateAnnual || 0), Number(v.installments)) : null;
  });
  private manual = false;
  private auto = false;

  constructor() {
    this.api.accounts().then((a) => this.accounts.set(a.accounts));
    effect(() => {
      const pay = this.suggested();
      if (pay === null || this.manual) return;
      untracked(() => { this.auto = true; this.form.controls.minimumPayment.setValue(pay); this.auto = false; });
    });
    this.form.controls.minimumPayment.valueChanges.subscribe(() => { if (!this.auto) this.manual = true; });
  }

  protected async save() {
    if (this.form.invalid || this.exceeds()) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const dest = v.destination && v.destination !== NO_SOURCE ? parseSource(v.destination, this.accounts()) : null;
    const body = {
      reference: v.reference || undefined,
      amount: Number(v.amount),
      date: dateToIso(v.date),
      interestRateAnnual: Number(v.interestRateAnnual),
      ...(v.installments ? { installments: Number(v.installments) } : {}),
      ...(v.minimumPayment ? { minimumPayment: Number(v.minimumPayment) } : {}),
      ...(v.insuranceRate ? { insuranceRate: Number(v.insuranceRate) } : {}),
      ...(this.isNew()
        ? (dest ? { accountId: dest.accountId } : {})
        : { currentBalance: Number(v.currentBalance ?? v.amount), ...(v.lastPaymentDate ? { lastPaymentDate: dateToIso(v.lastPaymentDate) } : {}) }),
    };
    this.saving.set(true);
    const ok = await this.notify.attempt(() => this.api.addDraw(this.line._id, body), 'line.drawSaved');
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}
