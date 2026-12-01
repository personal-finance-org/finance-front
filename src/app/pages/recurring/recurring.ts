import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Recurring } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { RecurringDialog } from '../recurring-dialog/recurring-dialog';
import { PayRecurringDialog } from '../pay-recurring-dialog/pay-recurring-dialog';

@Component({
  selector: 'app-recurring',
  imports: [LocalDatePipe, MoneyPipe, MatIcon, MatButton, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, TranslatePipe],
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

  constructor() { effect(() => { this.refresh.version(); untracked(() => this.load()); }); }

  private async load() { const r = await this.api.recurring(); this.items.set(r.items); this.monthlyTotal.set(r.monthlyTotal); }

  protected open(r?: Recurring) { this.dialog.open(RecurringDialog, { data: r ?? null }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected pay(r: Recurring) { this.dialog.open(PayRecurringDialog, { data: r }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected async toggle(r: Recurring) { if (await this.notify.attempt(() => this.api.updateRecurring(r._id, { active: !r.active }))) this.refresh.bump(); }
  protected async remove(r: Recurring) {
    if (!(await confirm(this.dialog, { title: 'rec.deleteTitle', message: 'rec.deleteMessage', params: { name: r.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteRecurring(r._id), 'rec.deleted')) this.refresh.bump();
  }
}
