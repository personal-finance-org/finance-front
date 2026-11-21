import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/api';
import { DEBT_ICONS, LocalDatePipe, MoneyPipe } from '../../core/format';
import { DebtsResponse } from '../../core/models';
import { Refresh } from '../../core/refresh';
import { DebtDialog } from '../debt-dialog/debt-dialog';

@Component({
  selector: 'app-debts',
  imports: [LocalDatePipe, RouterLink, MoneyPipe, MatIcon, MatButton, MatButtonToggleGroup, MatButtonToggle, TranslatePipe],
  templateUrl: './debts.html',
  styleUrl: './debts.scss',
})
export class DebtsPage {
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly refresh = inject(Refresh);
  protected readonly icons = DEBT_ICONS;
  protected readonly data = signal<DebtsResponse | null>(null);
  protected readonly status = signal('active');

  constructor() { effect(() => { this.refresh.version(); untracked(() => this.load()); }); }

  protected async load() { this.data.set(await this.api.debts(this.status() || undefined)); }
  protected open() { this.dialog.open(DebtDialog).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
}
