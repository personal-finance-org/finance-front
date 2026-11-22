import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { dateToIso, toDateInput, todayStr } from '../../core/utils/date';
import { FREQUENCIES } from '../../core/utils/constants';
import { Account, Category, Frequency, Recurring } from '../../core/models/models';
import { accountSource, parseSource, pocketSource } from '../../core/utils/source';
import { Notify } from '../../core/services/notify';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';
import { SourceField } from '../../shared/source-field/source-field';

@Component({
  selector: 'app-recurring-dialog',
  imports: [DateField, MoneyInput, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatPrefix, MatInput, MatSelect, MatOption, TranslatePipe],
  templateUrl: './recurring-dialog.html',
})
export class RecurringDialog {
  protected readonly ref = inject(MatDialogRef<RecurringDialog, boolean>);
  protected readonly data = inject<Recurring | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly freqs = FREQUENCIES;
  protected readonly accounts = signal<Account[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly form = this.fb.group({
    name: [this.data?.name ?? '', Validators.required],
    amount: [this.data?.amount ?? (null as number | null), [Validators.required, Validators.min(0.01)]],
    frequency: [(this.data?.frequency ?? 'monthly') as Frequency],
    nextDueDate: [this.data ? toDateInput(this.data.nextDueDate) : todayStr(), Validators.required],
    reminderDaysBefore: [this.data?.reminderDaysBefore ?? 3],
    source: [this.data ? (this.data.pocketId ? pocketSource(this.data.pocketId._id) : accountSource(this.data.accountId._id)) : '', Validators.required],
    categoryId: [this.data?.categoryId._id ?? '', Validators.required],
    notes: [this.data?.notes ?? ''],
  });

  constructor() {
    Promise.all([this.api.accounts(), this.api.categories('expense')]).then(([a, c]) => {
      this.accounts.set(a.accounts); this.categories.set(c);
      if (!this.data && a.accounts[0]) this.form.patchValue({ source: accountSource(a.accounts[0]._id) });
    });
  }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const src = parseSource(v.source, this.accounts());
    if (!src) return;
    const { source: _s, ...rest } = v;
    // pocketId: null quita el bolsillo habitual (al editar)
    const body = { ...rest, accountId: src.accountId, pocketId: src.pocketId ?? null, amount: Number(v.amount), nextDueDate: dateToIso(v.nextDueDate), reminderDaysBefore: Number(v.reminderDaysBefore), notes: v.notes || undefined };
    const ok = await this.notify.attempt(() => (this.data ? this.api.updateRecurring(this.data._id, body) : this.api.createRecurring(body)),
      this.data ? 'rec.updated' : 'rec.created');
    if (ok) this.ref.close(true);
  }
}
