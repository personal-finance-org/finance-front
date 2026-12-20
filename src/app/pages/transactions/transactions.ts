import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Account, Category, Paginated, Transaction } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { DateField } from '../../shared/date-field/date-field';
import { TransactionDialog } from '../transaction-dialog/transaction-dialog';

@Component({
  selector: 'app-transactions',
  imports: [DateField, ReactiveFormsModule, LocalDatePipe, MoneyPipe, MatIcon, MatButton, MatIconButton, MatFormField, MatLabel, MatSuffix, MatInput, MatSelect, MatOption, MatMenu, MatMenuItem, MatMenuTrigger, MatPaginator, TranslatePipe],
  templateUrl: './transactions.html',
  styleUrl: './transactions.scss',
})
export class TransactionsPage {
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  private readonly refresh = inject(Refresh);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly page = signal<Paginated<Transaction> | null>(null);
  protected readonly loading = signal(false);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(20);

  protected readonly filters = this.fb.group({ search: [''], type: [''], kind: [''], accountId: [''], categoryId: [''], from: [''], to: [''] });

  protected readonly groups = computed(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of this.page()?.data ?? []) {
      const day = new Date(t.date).toDateString();
      map.set(day, [...(map.get(day) ?? []), t]);
    }
    return [...map].map(([key, items]) => ({
      key, day: items[0].date, items,
      total: items.reduce((s, t) => s + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0),
    }));
  });

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Filtros que llegan en la URL (p. ej. desde Categorías: ?categoryId=…&from=…&to=…).
    const q = this.route.snapshot.queryParamMap;
    const keys = Object.keys(this.filters.controls) as (keyof typeof this.filters.controls)[];
    this.filters.patchValue(Object.fromEntries(keys.filter((k) => q.has(k)).map((k) => [k, q.get(k)!])), { emitEvent: false });
    Promise.all([this.api.accounts(true), this.api.categories()]).then(([a, c]) => { this.accounts.set(a.accounts); this.categories.set(c); });
    effect(() => { this.refresh.version(); untracked(() => this.load()); });
    this.filters.valueChanges.subscribe(() => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { this.pageIndex.set(0); this.syncUrl(); this.load(); }, 300);
    });
  }

  protected icon(t: Transaction) {
    if (t.cardId) return 'credit_card';
    return t.type === 'income' ? 'south_west' : t.type === 'transfer' ? (t.debtId ? 'credit_score' : 'sync_alt') : t.kind === 'debt_payment' ? 'credit_score' : t.kind === 'interest' ? 'percent' : t.kind === 'fee' ? 'account_balance' : t.kind === 'insurance' ? 'shield' : t.kind === 'recurring' ? 'event_repeat' : 'north_east';
  }

  protected async load() {
    const f = this.filters.getRawValue();
    this.loading.set(true);
    try {
      this.page.set(await this.api.transactions({
        ...f, type: f.type as never, kind: f.kind as never,
        from: f.from ? new Date(`${f.from}T00:00:00`).toISOString() : undefined,
        to: f.to ? new Date(`${f.to}T23:59:59`).toISOString() : undefined,
        page: this.pageIndex() + 1, limit: this.pageSize(),
      }));
    } finally { this.loading.set(false); }
  }

  /** La URL refleja los filtros: se puede recargar, volver atrás o compartir el enlace. */
  private syncUrl() {
    const f = this.filters.getRawValue();
    const queryParams = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v || null]));
    this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
  }

  protected onPage(e: PageEvent) { this.pageIndex.set(e.pageIndex); this.pageSize.set(e.pageSize); this.load(); }
  protected clear() { this.filters.reset(); }

  protected open(t?: Transaction) {
    this.dialog.open(TransactionDialog, { data: t ?? null }).afterClosed().subscribe((ok) => ok && this.refresh.bump());
  }

  protected async remove(t: Transaction) {
    if (t.kind === 'debt_payment' || t.debtId) { this.notify.info('tx.debtPaymentNote'); return; }
    if (!(await confirm(this.dialog, { title: 'tx.deleteTitle', message: 'tx.deleteMessage', confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteTransaction(t._id), 'tx.deleted')) this.refresh.bump();
  }
}
