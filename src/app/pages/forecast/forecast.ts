import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { I18n } from '../../core/i18n/i18n';
import { Forecast, ForecastItem, ForecastSuggestion, ForecastUnplanned } from '../../core/models/models';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Api } from '../../core/services/api';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { currentMonth, monthName, shiftMonth } from '../../core/utils/date';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { ForecastDialog, ForecastDialogData } from '../forecast-dialog/forecast-dialog';

const SOURCE_ICON: Record<string, string> = { recurring: 'event_repeat', debt: 'credit_score', budget: 'category', category: 'event_repeat' };

@Component({
  selector: 'app-forecast',
  imports: [NgTemplateOutlet, DatePipe, MoneyPipe, MatIcon, MatButton, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, TranslatePipe],
  templateUrl: './forecast.html',
  styleUrl: './forecast.scss',
})
export class ForecastPage {
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  private readonly refresh = inject(Refresh);
  private readonly i18n = inject(I18n);

  protected readonly current = currentMonth();
  protected readonly month = signal(this.current);
  protected readonly f = signal<Forecast | null>(null);
  protected readonly label = computed(() => monthName(this.month(), this.i18n.locale()));
  protected readonly expenses = computed(() => (this.f()?.items ?? []).filter((i) => i.type === 'expense'));
  protected readonly unplanned = computed(() => this.f()?.unplanned ?? []);
  protected readonly unplannedKey = (u: ForecastUnplanned) => `u:${u.categoryId ?? 'none'}`;
  protected readonly incomes = computed(() => (this.f()?.items ?? []).filter((i) => i.type === 'income'));
  /** % gastado frente al pronóstico (para la barra). */
  protected readonly usedPercent = computed(() => {
    const s = this.f()?.summary;
    return s?.expectedExpense ? Math.round((s.actualExpense / s.expectedExpense) * 100) : 0;
  });
  protected readonly sourceIcon = SOURCE_ICON;
  protected readonly locale = this.i18n.locale;
  /** Conceptos con el detalle de pagos abierto. */
  protected readonly expanded = signal(new Set<string>());
  protected readonly canExpand = (i: ForecastItem) => i.actual !== null || i.recurring.length > 0;
  /** Pagos de un gasto frecuente dentro del concepto. */
  protected readonly paymentsOf = (i: ForecastItem, recurringId: string) => i.payments.filter((p) => p.recurringId === recurringId);
  /** Pagos del concepto que no son de ninguno de sus gastos frecuentes. */
  protected readonly otherPayments = (i: ForecastItem) => {
    const ids = new Set(i.recurring.map((r) => r._id));
    return i.payments.filter((p) => !p.recurringId || !ids.has(p.recurringId));
  };
  protected readonly recurringNames = (s: ForecastSuggestion) => (s.recurring ?? []).map((r) => r.name).join(', ');
  protected readonly min100 = (n: number) => Math.min(Math.max(n, 0), 100);
  protected readonly abs = Math.abs;
  protected readonly sumOf = (rows: ForecastItem[], key: 'amount' | 'actual') => rows.reduce((s, r) => s + (r[key] ?? 0), 0);
  /** Pendiente solo de los conceptos que se pueden medir (con categoría u origen). */
  protected readonly sumPending = (rows: ForecastItem[]) => rows.reduce((s, r) => s + (r.actual === null ? 0 : r.remaining), 0);

  constructor() { effect(() => { this.refresh.version(); this.month(); untracked(() => this.load()); }); }

  private async load() { this.f.set(await this.api.forecast(this.month())); }

  protected toggle(id: string) {
    this.expanded.update((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  }

  protected move(delta: number) { this.month.set(shiftMonth(this.month(), delta)); }

  private openDialog(data: Omit<ForecastDialogData, 'month'>) {
    this.dialog.open(ForecastDialog, { data: { month: this.month(), ...data } }).afterClosed().subscribe((ok) => ok && this.refresh.bump());
  }
  protected add() { this.openDialog({}); }
  protected edit(item: ForecastItem) { this.openDialog({ item }); }
  /** Agregar con ajustes (valor, fija o solo este mes). */
  protected customize(suggestion: ForecastSuggestion) { this.openDialog({ suggestion }); }

  /** Gasto no planeado → concepto del pronóstico (se ajusta valor y periodicidad en el diálogo). */
  protected addUnplanned(u: ForecastUnplanned) {
    if (!u.categoryId) return;
    this.openDialog({ prefill: { name: u.name ?? '', amount: u.actual, categoryId: u.categoryId } });
  }

  /** Agrega la sugerencia tal cual como concepto fijo. */
  protected async accept(s: ForecastSuggestion) {
    if (await this.notify.attempt(() => this.api.createForecastItem(this.fromSuggestion(s)), 'fc.created')) this.refresh.bump();
  }

  protected async acceptAll() {
    const list = this.f()?.suggestions ?? [];
    if (!list.length) return;
    if (await this.notify.attempt(() => this.api.createForecastItems(list.map((s) => this.fromSuggestion(s))), 'fc.addedAll', { count: list.length })) {
      this.refresh.bump();
    }
  }

  /** El mínimo, presupuesto o gasto frecuente cambió: pasa el valor nuevo al concepto. */
  protected async syncAmount(item: ForecastItem) {
    if (item.sourceAmount === null) return;
    if (await this.notify.attempt(() => this.api.updateForecastItem(item._id, { amount: item.sourceAmount }), 'fc.updated')) this.refresh.bump();
  }

  protected async remove(item: ForecastItem) {
    const ok = await confirm(this.dialog, {
      title: 'fc.deleteTitle', params: { name: item.name }, confirm: 'common.delete', danger: true,
      message: item.fixed ? 'fc.deleteFixedMessage' : 'fc.deleteOnceMessage',
    });
    if (ok && (await this.notify.attempt(() => this.api.deleteForecastItem(item._id), 'fc.deleted'))) this.refresh.bump();
  }

  private fromSuggestion(s: ForecastSuggestion) {
    return {
      name: s.name, amount: s.amount, type: s.type, categoryId: s.categoryId,
      source: s.source, sourceId: s.sourceId, month: null, startMonth: this.month(),
    };
  }
}
