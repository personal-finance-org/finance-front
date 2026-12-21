import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Category, Frequency, Recurring } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { RecurringDialog } from '../recurring-dialog/recurring-dialog';
import { PayRecurringDialog } from '../pay-recurring-dialog/pay-recurring-dialog';

/** Cuántas veces al mes cae un pago según su frecuencia (igual que en el back). */
const MONTHLY_FACTOR: Record<Frequency, number> = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, bimonthly: 1 / 2, yearly: 1 / 12 };

/** Lo que se va al mes en pagos frecuentes de una categoría, y qué parte de su presupuesto se lleva. */
export interface RecurringByCategory {
  id: string; name: string; icon?: string; count: number; monthly: number; budget?: number; percent?: number;
}

@Component({
  selector: 'app-recurring',
  imports: [LocalDatePipe, MoneyPipe, MatIcon, MatButton, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, MatTooltip, TranslatePipe],
  templateUrl: './recurring.html',
  styleUrl: './recurring.scss',
})
export class RecurringPage {
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  private readonly refresh = inject(Refresh);
  protected readonly items = signal<Recurring[]>([]);
  protected readonly monthlyTotal = signal(0);
  private readonly budgets = signal<Record<string, number | undefined>>({});
  /** Categoría elegida en el desglose: filtra las tarjetas. */
  protected readonly filter = signal<string | null>(null);

  /** Solo las categorías que tienen pagos frecuentes activos, de la más costosa a la menos. */
  protected readonly byCategory = computed<RecurringByCategory[]>(() => {
    const groups = new Map<string, RecurringByCategory>();
    for (const r of this.items()) {
      if (!r.active) continue;
      const c = r.categoryId;
      const g = groups.get(c._id) ?? { id: c._id, name: c.name, icon: c.icon, count: 0, monthly: 0 };
      g.count++;
      g.monthly += r.amount * MONTHLY_FACTOR[r.frequency];
      groups.set(c._id, g);
    }
    const budgets = this.budgets();
    return [...groups.values()]
      .map((g) => {
        const budget = budgets[g.id] || undefined;
        return { ...g, monthly: Math.round(g.monthly), budget, percent: budget ? Math.round((g.monthly / budget) * 100) : undefined };
      })
      .sort((a, b) => b.monthly - a.monthly);
  });

  protected readonly selected = computed(() => this.byCategory().find((c) => c.id === this.filter()));

  protected readonly shown = computed(() => {
    const f = this.filter();
    return f ? this.items().filter((r) => r.categoryId._id === f) : this.items();
  });

  constructor() { effect(() => { this.refresh.version(); untracked(() => this.load()); }); }

  private async load() {
    const [r, cats] = await Promise.all([this.api.recurring(), this.api.categories('expense')]);
    this.items.set(r.items);
    this.monthlyTotal.set(r.monthlyTotal);
    this.budgets.set(Object.fromEntries(cats.map((c: Category) => [c._id, c.monthlyBudget])));
    // Si la categoría filtrada ya no tiene pagos, se quita el filtro.
    const f = this.filter();
    if (f && !r.items.some((i) => i.categoryId._id === f)) this.filter.set(null);
  }

  protected pick(id: string) { this.filter.update((f) => (f === id ? null : id)); }

  protected open(r?: Recurring) { this.dialog.open(RecurringDialog, { data: r ?? null }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected pay(r: Recurring) { this.dialog.open(PayRecurringDialog, { data: r }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected async toggle(r: Recurring) { if (await this.notify.attempt(() => this.api.updateRecurring(r._id, { active: !r.active }))) this.refresh.bump(); }
  protected async remove(r: Recurring) {
    if (!(await confirm(this.dialog, { title: 'rec.deleteTitle', message: 'rec.deleteMessage', params: { name: r.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteRecurring(r._id), 'rec.deleted')) this.refresh.bump();
  }
}
