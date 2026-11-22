import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { currentMonth, monthName, shiftMonth, shortMonth } from '../../core/utils/date';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { I18n } from '../../core/i18n/i18n';
import { HistoryReport, MonthlyReport } from '../../core/models/models';
import { Refresh } from '../../core/services/refresh';
import { Bars } from '../../shared/bars/bars';
import { Donut } from '../../shared/donut/donut';

@Component({
  selector: 'app-reports',
  imports: [MoneyPipe, MatIcon, MatIconButton, Donut, Bars, TranslatePipe],
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class ReportsPage {
  private readonly api = inject(Api);
  private readonly refresh = inject(Refresh);
  private readonly i18n = inject(I18n);
  protected readonly current = currentMonth();
  protected readonly month = signal(this.current);
  protected readonly m = signal<MonthlyReport | null>(null);
  protected readonly h = signal<HistoryReport | null>(null);
  protected readonly loading = signal(false);

  protected readonly label = computed(() => monthName(this.month(), this.i18n.locale()));
  protected readonly name = (m: string) => monthName(m, this.i18n.locale());
  protected readonly abs = Math.abs;
  protected readonly min100 = (n: number) => Math.min(n, 100);
  protected readonly reversed = (h: HistoryReport) => [...h.series].reverse();
  protected readonly dailyPoints = computed(() => (this.m()?.daily ?? []).map((d) => ({ label: d.date.slice(8), income: d.income, expense: d.expense })));
  protected readonly historyPoints = computed(() => (this.h()?.series ?? []).map((s, i) => {
    const [y, mo] = s.month.split('-').map(Number);
    return { label: shortMonth(y, mo, this.i18n.locale()), sub: i === 0 || mo === 1 ? String(y) : undefined, income: s.income, expense: s.expense };
  }));
  protected readonly expenseSlices = computed(() => (this.m()?.expenseByCategory ?? []).map((c) => ({ label: c.name, value: c.total, icon: c.icon })));
  protected readonly incomeSlices = computed(() => (this.m()?.incomeByCategory ?? []).map((c) => ({ label: c.name, value: c.total, icon: c.icon })));

  constructor() { effect(() => { this.refresh.version(); this.month(); untracked(() => this.load()); }); }

  protected move(delta: number) { this.month.set(shiftMonth(this.month(), delta)); }

  private async load() {
    this.loading.set(true);
    try {
      const [m, h] = await Promise.all([this.api.monthly(this.month()), this.api.history(12)]);
      this.m.set(m); this.h.set(h);
    } finally { this.loading.set(false); }
  }
}
