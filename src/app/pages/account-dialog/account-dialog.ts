import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { ACCOUNT_TYPES } from '../../core/utils/constants';
import { Account, AccountType } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

/** 4x1000: paga, es la cuenta exenta (hasta 350 UVT) o no aplica (bonos, tarjetas de beneficios). */
type GmfMode = 'taxed' | 'exempt' | 'none';

@Component({
  selector: 'app-account-dialog',
  imports: [MoneyInput, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatHint, MatLabel, MatPrefix, MatInput, MatSelect, MatOption, MatCheckbox, TranslatePipe],
  templateUrl: './account-dialog.html',
  styleUrl: './account-dialog.scss',
})
export class AccountDialog {
  protected readonly ref = inject(MatDialogRef<AccountDialog, boolean>);
  protected readonly data = inject<Account | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly types = ACCOUNT_TYPES;
  protected readonly form = this.fb.group({
    name: [this.data?.name ?? '', [Validators.required, Validators.maxLength(60)]],
    type: [(this.data?.type ?? 'bank') as AccountType],
    balance: [0 as number | null],
    description: [this.data?.description ?? ''],
    allowNegative: [this.data?.allowNegative ?? false],
    gmf: [(this.data?.noGmf ? 'none' : this.data?.gmfExempt ? 'exempt' : 'taxed') as GmfMode],
  });
  protected readonly gmfModes: GmfMode[] = ['taxed', 'exempt', 'none'];

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { balance, gmf, ...rest } = this.form.getRawValue();
    const body = { ...rest, description: rest.description || undefined, gmfExempt: gmf === 'exempt', noGmf: gmf === 'none' };
    const ok = await this.notify.attempt(() => (this.data ? this.api.updateAccount(this.data._id, body) : this.api.createAccount({ ...body, balance: Number(balance ?? 0) })),
      this.data ? 'acc.updated' : 'acc.created');
    if (ok) this.ref.close(true);
  }
}
