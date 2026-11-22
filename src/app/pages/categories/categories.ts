import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { BudgetRow, Category } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { CategoryDialog } from '../category-dialog/category-dialog';

@Component({
  selector: 'app-categories',
  imports: [MoneyPipe, MatIcon, MatButton, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, TranslatePipe],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class CategoriesPage {
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  private readonly refresh = inject(Refresh);
  private readonly categories = signal<Category[]>([]);
  private readonly budgets = signal<BudgetRow[]>([]);

  protected readonly groups = () => [
    { type: 'expense', items: this.categories().filter((c) => c.type === 'expense') },
    { type: 'income', items: this.categories().filter((c) => c.type === 'income') },
  ];
  protected readonly budget = (c: Category) => this.budgets().find((b) => b.categoryId === c._id);
  protected readonly min100 = (n: number) => Math.min(n, 100);

  constructor() { effect(() => { this.refresh.version(); untracked(() => this.load()); }); }

  private async load() {
    const [c, m] = await Promise.all([this.api.categories(), this.api.monthly()]);
    this.categories.set(c); this.budgets.set(m.budgets);
  }
  protected open(c?: Category) { this.dialog.open(CategoryDialog, { data: c ?? null }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected async remove(c: Category) {
    if (!(await confirm(this.dialog, { title: 'cat.deleteTitle', message: 'cat.deleteMessage', params: { name: c.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteCategory(c._id), 'cat.deleted')) this.refresh.bump();
  }
}
