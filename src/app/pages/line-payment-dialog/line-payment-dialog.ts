import { Component, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Account, Debt } from '../../core/models/models';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { dateToIso, todayStr } from '../../core/utils/date';
import { debtPaymentSource, parseSource } from '../../core/utils/source';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';
import { SourceField } from '../../shared/source-field/source-field';

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Pagar el mes de un cupo rotativo: por cada obligación, capital, intereses y seguro. Vienen estimados (intereses
 * y seguro por días; el capital es lo que queda de la cuota) y se ajustan para que queden igual al extracto.
 */
@Component({
  selector: 'app-line-payment-dialog',
  imports: [DateField, MoneyInput, MoneyPipe, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, TranslatePipe],
  templateUrl: './line-payment-dialog.html',
  styleUrl: './line-payment-dialog.scss',
})
export class LinePaymentDialog {
  protected readonly ref = inject(MatDialogRef<LinePaymentDialog, boolean>);
  protected readonly line = inject<Debt>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly accounts = signal<Account[]>([]);
  protected readonly saving = signal(false);
  protected readonly obligations = (this.line.obligations ?? []).filter((o) => o.status === 'active');
  protected readonly items: FormArray = this.fb.array(this.obligations.map((o) => {
    const interest = o.monthInterest ?? 0;
    const insurance = o.monthInsurance ?? 0;
    const capital = Math.min(o.currentBalance, Math.max(0, r2((o.minimumPayment || 0) - interest - insurance)));
    return this.fb.group({ debtId: [o._id], capital: [capital as number | null], interest: [interest as number | null], insurance: [insurance as number | null] });
  }));
  protected readonly form = this.fb.group({ source: ['', Validators.required], date: [todayStr()], items: this.items });
  private readonly v = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly rowTotal = (i: number) => {
    const x = (this.v().items ?? [])[i] ?? {};
    return r2(Number(x.capital || 0) + Number(x.interest || 0) + Number(x.insurance || 0));
  };
  protected readonly total = computed(() => r2((this.v().items ?? []).reduce((s: number, x: any) => s + Number(x.capital || 0) + Number(x.interest || 0) + Number(x.insurance || 0), 0)));

  constructor() {
    this.api.accounts().then((a) => {
      this.accounts.set(a.accounts);
      // la cuenta habitual del cupo, si tiene plata
      const value = debtPaymentSource(this.line);
      const src = value ? parseSource(value, a.accounts) : null;
      const acc = src ? a.accounts.find((x) => x._id === src.accountId) : undefined;
      if (src && acc && acc.balance > 0 && !this.form.controls.source.value) this.form.patchValue({ source: value });
    });
  }

  protected short(o: Debt) { return o.reference || o.name; }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const src = parseSource(v.source, this.accounts());
    const items = (v.items as { debtId: string; capital: number | null; interest: number | null; insurance: number | null }[])
      .map((x) => ({ debtId: x.debtId, capital: Number(x.capital || 0), interest: Number(x.interest || 0), insurance: Number(x.insurance || 0) }))
      .filter((x) => x.capital + x.interest + x.insurance > 0);
    if (!items.length) return;
    this.saving.set(true);
    const ok = await this.notify.attempt(
      () => this.api.payCreditLine(this.line._id, { items, date: dateToIso(v.date), ...(src ? { accountId: src.accountId, pocketId: src.pocketId } : {}) }),
      'line.paid',
    );
    this.saving.set(false);
    if (ok) this.ref.close(true);
  }
}
