import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { dateToIso, todayStr } from '../../core/utils/date';
import { Account, Debt, Recurring } from '../../core/models/models';
import { recurringSource, sourceBody } from '../../core/utils/source';
import { usableCards } from '../../core/utils/credit';
import { Notify } from '../../core/services/notify';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';
import { SourceField } from '../../shared/source-field/source-field';

@Component({
  selector: 'app-pay-recurring-dialog',
  imports: [DateField, MoneyInput, SourceField, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatPrefix, MatInput, TranslatePipe],
  templateUrl: './pay-recurring-dialog.html',
  styleUrl: './pay-recurring-dialog.scss',
})
export class PayRecurringDialog {
  protected readonly ref = inject(MatDialogRef<PayRecurringDialog, boolean>);
  protected readonly item = inject<Recurring>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly accounts = signal<Account[]>([]);
  protected readonly cards = signal<Debt[]>([]);
  protected readonly form = this.fb.group({
    amount: [this.item.amount as number | null, Validators.required],
    source: [recurringSource(this.item)],
    date: [todayStr()],
  });
  constructor() {
    this.api.accounts().then((a) => this.accounts.set(a.accounts));
    this.api.debts().then((d) => this.cards.set(usableCards(d.items)));
  }

  protected async pay() {
    const v = this.form.getRawValue();
    const src = sourceBody(v.source, this.accounts());
    const ok = await this.notify.attempt(() => this.api.payRecurring(this.item._id, { amount: Number(v.amount), ...src, date: dateToIso(v.date) }), 'rec.paid');
    if (ok) this.ref.close(true);
  }
}
