import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { Auth } from '../../core/services/auth';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { monthName } from '../../core/utils/date';
import { I18n } from '../../core/i18n/i18n';
import { Dashboard } from '../../core/models/models';
import { Refresh } from '../../core/services/refresh';
import { Donut } from '../../shared/donut/donut';

@Component({
  selector: 'app-dashboard',
  imports: [MoneyPipe, LocalDatePipe, RouterLink, MatIcon, MatButton, Donut, TranslatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardPage {
  private readonly api = inject(Api);
  private readonly refresh = inject(Refresh);
  private readonly auth = inject(Auth);
  private readonly i18n = inject(I18n);
  protected readonly d = signal<Dashboard | null>(null);
  protected readonly loading = signal(false);
  protected readonly firstName = () => (this.auth.user()?.name ?? '').split(' ')[0];
  protected readonly monthLabel = () => (this.d() ? monthName(this.d()!.month.month, this.i18n.locale()) : '');
  protected readonly slices = () => (this.d()?.topExpenseCategories ?? []).map((c) => ({ label: c.name, value: c.total, icon: c.icon }));

  constructor() {
    effect(() => { this.refresh.version(); untracked(() => this.load()); });
  }

  private async load() {
    this.loading.set(true);
    try { this.d.set(await this.api.dashboard()); } finally { this.loading.set(false); }
  }
}
