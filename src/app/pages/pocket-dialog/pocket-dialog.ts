import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Account, Pocket } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

export interface PocketDialogData { pocket?: Pocket; accountId?: string; accounts: Account[]; }

@Component({
  selector: 'app-pocket-dialog',
  imports: [MoneyInput, ReactiveFormsModule, MoneyPipe, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatError, MatPrefix, MatInput, MatSelect, MatOption, TranslatePipe],
  templateUrl: './pocket-dialog.html',
  styleUrl: './pocket-dialog.scss',
})
export class PocketDialog {
  protected readonly ref = inject(MatDialogRef<PocketDialog, boolean>);
  protected readonly data = inject<PocketDialogData>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    accountId: [this.data.accountId ?? this.data.accounts[0]?._id ?? '', this.data.pocket ? [] : [Validators.required]],
    name: [this.data.pocket?.name ?? '', [Validators.required, Validators.maxLength(60)]],
    icon: [this.data.pocket?.icon ?? ''],
    goal: [(this.data.pocket?.goal ?? null) as number | null],
    amount: [null as number | null],
  });
  private readonly accountId = toSignal(this.form.controls.accountId.valueChanges, { initialValue: this.form.controls.accountId.value });
  private readonly amount = toSignal(this.form.controls.amount.valueChanges, { initialValue: null as number | null });
  protected readonly available = computed(() => this.data.accounts.find((a) => a._id === this.accountId())?.balance ?? 0);
  protected readonly tooMuch = computed(() => Number(this.amount() ?? 0) > this.available());

  protected async save() {
    if (this.form.invalid || this.tooMuch()) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const base = { name: v.name, icon: v.icon || undefined };
    const ok = await this.notify.attempt(() => this.data.pocket
      ? this.api.updatePocket(this.data.pocket._id, { ...base, goal: v.goal ? Number(v.goal) : 0 })
      : this.api.createPocket({ ...base, accountId: v.accountId, goal: v.goal ? Number(v.goal) : undefined, amount: v.amount ? Number(v.amount) : undefined }),
    this.data.pocket ? 'pocket.updated' : 'pocket.created');
    if (ok) this.ref.close(true);
  }
}
