import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Debt } from '../../core/models/models';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { dateToIso, todayStr } from '../../core/utils/date';
import { DateField } from '../../shared/date-field/date-field';
import { MoneyInput } from '../../shared/money-input/money-input';

/** Registrar los intereses que cobró el banco en la tarjeta (viene el estimado; se ajusta al extracto). */
@Component({
  selector: 'app-interest-dialog',
  imports: [DateField, MoneyInput, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatInput, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'debt.interestTitle' | translate: { name: debt.name } }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="intform" (ngSubmit)="save()" class="f">
        <mat-form-field>
          <mat-label>{{ 'debt.interestAmount' | translate }}</mat-label>
          <span matTextPrefix>$&nbsp;</span><input matInput appMoney formControlName="amount" />
          <mat-hint>{{ 'debt.interestAmountHint' | translate }}</mat-hint>
        </mat-form-field>
        <app-date-field [label]="'tx.date' | translate" formControlName="date" />
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end" class="dialog-actions">
      <button matButton (click)="ref.close()">{{ 'common.cancel' | translate }}</button>
      <button matButton="filled" form="intform">{{ 'common.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: `.f { display: flex; flex-direction: column; gap: 18px; }`,
})
export class InterestDialog {
  protected readonly ref = inject(MatDialogRef<InterestDialog, boolean>);
  protected readonly debt = inject<Debt>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    amount: [(this.debt.monthInterest || null) as number | null, [Validators.required, Validators.min(0.01)]],
    date: [todayStr()],
  });

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    if (await this.notify.attempt(() => this.api.addDebtInterest(this.debt._id, { amount: Number(v.amount), date: dateToIso(v.date) }), 'debt.interestSaved')) this.ref.close(true);
  }
}
