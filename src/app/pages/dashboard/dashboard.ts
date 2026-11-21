import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { LocalDatePipe, MoneyPipe, monthName } from '../../core/format';
import { I18n } from '../../core/i18n';
import { Dashboard } from '../../core/models';
import { Refresh } from '../../core/refresh';
import { Donut } from '../../shared/charts';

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
