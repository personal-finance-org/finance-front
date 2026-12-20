import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { DEBT_ICONS } from '../../core/utils/constants';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Debt, DebtsResponse } from '../../core/models/models';
import { creditUsedPct, cardUpToDate } from '../../core/utils/credit';
import { Refresh } from '../../core/services/refresh';
import { ChargeDialog } from '../charge-dialog/charge-dialog';
import { DebtDialog } from '../debt-dialog/debt-dialog';
import { openPay } from '../payment-dialog/payment-dialog';
import { LinePaymentDialog } from '../line-payment-dialog/line-payment-dialog';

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
  protected readonly usedPct = creditUsedPct;
  protected readonly data = signal<DebtsResponse | null>(null);
  protected readonly status = signal('active');
  protected readonly upToDate = cardUpToDate;

  constructor() { effect(() => { this.refresh.version(); untracked(() => this.load()); }); }

  protected async load() { this.data.set(await this.api.debts(this.status() || undefined)); }
  /** Agrega un gasto a la deuda directo desde la lista (la tarjeta es un enlace: no navegar). */
  protected charge(e: Event, d: Debt) {
    e.preventDefault();
    e.stopPropagation();
    this.dialog.open(ChargeDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump());
  }
  /** Pagar desde la lista: mismo diálogo que en el detalle, con el mínimo ya cargado. */
  protected pay(e: Event, d: Debt) {
    e.preventDefault();
    e.stopPropagation();
    // un cupo rotativo se paga por obligación (capital, intereses y seguro de cada una)
    const done = d.type === 'credit_line' ? this.dialog.open(LinePaymentDialog, { data: d, maxWidth: '760px', width: '95vw' }).afterClosed() : openPay(this.dialog, d);
    done.subscribe((ok) => ok && this.refresh.bump());
  }
  protected open() { this.dialog.open(DebtDialog).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
}
