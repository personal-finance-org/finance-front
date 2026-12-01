import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { Category } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

@Component({
  selector: 'app-category-dialog',
  imports: [MoneyInput, ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatFormField, MatLabel, MatHint, MatPrefix, MatInput, MatSelect, MatOption, TranslatePipe],
  templateUrl: './category-dialog.html',
  styleUrl: './category-dialog.scss',
})
export class CategoryDialog {
  protected readonly ref = inject(MatDialogRef<CategoryDialog, boolean>);
  protected readonly data = inject<Category | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly form = this.fb.group({
    type: [(this.data?.type ?? 'expense') as 'income' | 'expense'],
    name: [this.data?.name ?? '', [Validators.required, Validators.maxLength(60)]],
    icon: [this.data?.icon ?? ''],
    monthlyBudget: [this.data?.monthlyBudget ?? (null as number | null)],
  });

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const body = { name: v.name, icon: v.icon || undefined, monthlyBudget: v.type === 'expense' && v.monthlyBudget != null ? Number(v.monthlyBudget) : undefined };
    const ok = await this.notify.attempt(() => (this.data ? this.api.updateCategory(this.data._id, body) : this.api.createCategory({ ...body, type: v.type })),
      this.data ? 'cat.updated' : 'cat.created');
    if (ok) this.ref.close(true);
  }
}
