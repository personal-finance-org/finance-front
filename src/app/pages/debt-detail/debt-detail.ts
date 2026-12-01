import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { DEBT_ICONS } from '../../core/utils/constants';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Debt, DebtPayment } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { ChargeDialog } from '../charge-dialog/charge-dialog';
import { DebtDialog } from '../debt-dialog/debt-dialog';
import { PaymentDialog } from '../payment-dialog/payment-dialog';

@Component({
  selector: 'app-debt-detail',
  imports: [LocalDatePipe, RouterLink, MoneyPipe, MatIcon, MatButton, MatIconButton, TranslatePipe],
  templateUrl: './debt-detail.html',
  styleUrl: './debt-detail.scss',
})
export class DebtDetailPage {
  readonly id = input.required<string>();
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  private readonly router = inject(Router);
  private readonly refresh = inject(Refresh);
  protected readonly icons = DEBT_ICONS;
  protected readonly debt = signal<Debt | null>(null);
  protected readonly payments = signal<DebtPayment[]>([]);

  constructor() { effect(() => { this.refresh.version(); this.id(); untracked(() => this.load()); }); }

  private async load() {
    const [d, p] = await Promise.all([this.api.debt(this.id()), this.api.debtPayments(this.id())]);
    this.debt.set(d); this.payments.set(p.data);
  }

  protected pay(d: Debt) { this.dialog.open(PaymentDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected charge(d: Debt) { this.dialog.open(ChargeDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected edit(d: Debt) { this.dialog.open(DebtDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }

  protected payMin(d: Debt) {
    // Abre el diálogo con el mínimo ya cargado para elegir el bolsillo.
    const ref = this.dialog.open(PaymentDialog, { data: d });
    ref.componentInstance['fill'](Math.min(d.minimumPayment, d.currentBalance));
    ref.afterClosed().subscribe((ok) => ok && this.refresh.bump());
  }

  protected async removePayment(p: DebtPayment) {
    const isCharge = p.kind === 'charge';
    const ok = await confirm(this.dialog, isCharge
      ? { title: 'debt.deleteChargeTitle', message: 'debt.deleteChargeMessage', confirm: 'common.delete', danger: true }
      : { title: 'debt.deletePaymentTitle', message: 'debt.deletePaymentMessage', confirm: 'common.delete', danger: true });
    if (!ok) return;
    if (await this.notify.attempt(() => this.api.deleteDebtPayment(this.id(), p._id), isCharge ? 'debt.chargeDeleted' : 'debt.paymentDeleted')) this.refresh.bump();
  }

  protected async remove(d: Debt) {
    if (!(await confirm(this.dialog, { title: 'debt.deleteTitle', message: 'debt.deleteMessage', params: { name: d.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteDebt(d._id), 'debt.deleted')) { this.refresh.bump(); this.router.navigateByUrl('/deudas'); }
  }
}
