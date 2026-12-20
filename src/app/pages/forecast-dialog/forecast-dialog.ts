import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatCheckbox } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Category, ForecastItem, ForecastSuggestion } from '../../core/models/models';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { MoneyInput } from '../../shared/money-input/money-input';

export interface ForecastDialogData {
  /** Mes que se está viendo ("YYYY-MM"). */
  month: string;
  /** Concepto a editar. */
  item?: ForecastItem;
  /** Sugerencia que se va a agregar (se puede ajustar el valor antes de guardar). */
  suggestion?: ForecastSuggestion;
  /** Valores iniciales para un concepto nuevo (p. ej. desde un gasto no planeado). */
  prefill?: { name: string; amount: number; categoryId: string };
}

@Component({
  selector: 'app-forecast-dialog',
  imports: [MoneyInput, ReactiveFormsModule, MatCheckbox, MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatButtonToggleGroup, MatButtonToggle, MatFormField, MatLabel, MatHint, MatPrefix, MatInput, MatSelect, MatOption, TranslatePipe],
  templateUrl: './forecast-dialog.html',
})
export class ForecastDialog {
  protected readonly ref = inject(MatDialogRef<ForecastDialog, boolean>);
  protected readonly data = inject<ForecastDialogData>(MAT_DIALOG_DATA);
  private readonly api = inject(Api);
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly item = this.data.item;
  private readonly sug = this.data.suggestion;
  private readonly pre = this.data.prefill;

  protected readonly categories = signal<Category[]>([]);
  protected readonly form = this.fb.group({
    type: [(this.item?.type ?? this.sug?.type ?? 'expense') as 'income' | 'expense'],
    name: [this.item?.name ?? this.sug?.name ?? this.pre?.name ?? '', [Validators.required, Validators.maxLength(80)]],
    amount: [this.item?.amount ?? this.sug?.amount ?? this.pre?.amount ?? (null as number | null), [Validators.required, Validators.min(0.01)]],
    categoryId: [this.item?.category?._id ?? this.sug?.categoryId ?? this.pre?.categoryId ?? ''],
    repeat: [(this.item ? (this.item.fixed ? 'fixed' : 'once') : 'fixed') as 'fixed' | 'once'],
    notes: [this.item?.notes ?? ''],
    /** Solo con origen: el valor lo fija el usuario en vez de salir del origen cada mes. */
    manual: [this.item?.manual ?? false],
  });
  private readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  protected readonly typeCategories = computed(() => this.categories().filter((c) => c.type === this.type()));
  /** Los conceptos que vienen de una sugerencia se miden contra su origen: la categoría es solo informativa. */
  protected readonly linked = !!(this.item?.source ?? this.sug);
  /** Lo que dice el origen este mes (el valor de un concepto vivo). */
  private readonly liveValue = this.item ? (this.item.live ? this.item.amount : (this.item.sourceAmount ?? this.item.amount)) : this.sug?.amount;
  protected readonly manual = toSignal(this.form.controls.manual.valueChanges, { initialValue: this.form.controls.manual.value });

  constructor() {
    this.api.categories().then((c) => this.categories.set(c));
    this.form.controls.type.valueChanges.subscribe(() => this.form.patchValue({ categoryId: '' }));
    // con origen y sin valor manual, el valor sale del origen: no se edita
    const syncAmount = (manual: boolean) => {
      if (!this.linked) return;
      const amount = this.form.controls.amount;
      if (manual) amount.enable();
      else { amount.setValue(this.liveValue ?? amount.value); amount.disable(); }
    };
    syncAmount(this.form.controls.manual.value);
    this.form.controls.manual.valueChanges.subscribe(syncAmount);
  }

  protected async save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const once = v.repeat === 'once';
    const live = this.linked && !v.manual;
    const body: Record<string, unknown> = {
      name: v.name.trim(),
      notes: v.notes || undefined,
      month: once ? (this.item?.month ?? this.data.month) : null,
    };
    // un concepto vivo no guarda valor propio al editarlo (al crearlo se guarda el de la sugerencia)
    if (!(live && this.item)) body['amount'] = Number(v.amount);
    if (this.linked) body['manual'] = v.manual;
    if (this.item) {
      body['categoryId'] = v.categoryId || null;
      if (!once && !this.item.fixed) body['startMonth'] = this.item.month ?? this.data.month;
    } else {
      Object.assign(body, {
        type: v.type,
        categoryId: v.categoryId || undefined,
        startMonth: once ? undefined : this.data.month,
        source: this.sug?.source,
        sourceId: this.sug?.sourceId,
      });
    }
    const ok = await this.notify.attempt(
      () => (this.item ? this.api.updateForecastItem(this.item._id, body) : this.api.createForecastItem(body)),
      this.item ? 'fc.updated' : 'fc.created',
    );
    if (ok) this.ref.close(true);
  }
}
