import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { ACCOUNT_ICONS } from '../../core/utils/constants';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Account, AccountGmf, Debt, Pocket } from '../../core/models/models';
import { cardUpToDate, creditUsedPct, usableCards } from '../../core/utils/credit';
import { openPay } from '../payment-dialog/payment-dialog';
import { RouterLink } from '@angular/router';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { PocketDialog } from '../pocket-dialog/pocket-dialog';
import { PocketHistoryDialog } from '../pocket-history-dialog/pocket-history-dialog';
import { PocketMoveDialog } from '../pocket-move-dialog/pocket-move-dialog';
import { TransactionDialog } from '../transaction-dialog/transaction-dialog';
import { AccountDialog } from '../account-dialog/account-dialog';

@Component({
  selector: 'app-accounts',
  imports: [MoneyPipe, MatIcon, MatButton, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, MatSlideToggle, RouterLink, TranslatePipe],
  templateUrl: './accounts.html',
  styleUrl: './accounts.scss',
})
export class AccountsPage {
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(Notify);
  private readonly refresh = inject(Refresh);
  protected readonly icons = ACCOUNT_ICONS;
  protected readonly accounts = signal<Account[]>([]);
  protected readonly total = signal(0);
  protected readonly inPockets = signal(0);
  protected readonly grandTotal = signal(0);
  protected readonly showArchived = signal(false);
  /** Tarjetas de crédito vigentes: se muestran aparte, no suman al disponible (son plata que se debe). */
  protected readonly cards = signal<Debt[]>([]);
  protected readonly usedPct = creditUsedPct;
  protected readonly upToDate = cardUpToDate;

  constructor() { effect(() => { this.refresh.version(); untracked(() => this.load()); }); }

  protected async load() {
    const r = await this.api.accounts(this.showArchived());
    this.accounts.set(r.accounts); this.total.set(r.total); this.inPockets.set(r.inPockets); this.grandTotal.set(r.grandTotal);
    this.cards.set(usableCards((await this.api.debts()).items));
  }
  /** Nombre de la cuenta (y bolsillo) con que se paga normalmente una tarjeta. */
  protected payFrom(c: Debt): string | null {
    const acc = this.accounts().find((a) => a._id === c.paymentAccountId);
    if (!acc) return null;
    const p = c.paymentPocketId ? acc.pockets.find((x) => x._id === c.paymentPocketId) : null;
    return p ? `${p.icon || '👛'} ${p.name} · ${acc.name}` : acc.name;
  }
  protected payCard(c: Debt) { openPay(this.dialog, c).subscribe((ok) => ok && this.refresh.bump()); }
  protected pct = (p: Pocket) => Math.min(100, Math.round((p.balance / (p.goal || 1)) * 100));
  protected gmfPct = (g: AccountGmf) => Math.min(100, Math.round((g.used / (g.limit || 1)) * 100));

  private done(ref: { afterClosed(): { subscribe(fn: (ok: boolean | undefined) => void): unknown } }) { ref.afterClosed().subscribe((ok) => ok && this.refresh.bump()); }

  protected open(a?: Account) { this.done(this.dialog.open(AccountDialog, { data: a ?? null })); }
  protected transfer() { this.done(this.dialog.open(TransactionDialog)); }

  protected newPocket(a?: Account) {
    this.done(this.dialog.open(PocketDialog, { data: { accountId: a?._id, accounts: this.accounts().filter((x) => !x.archived) } }));
  }
  protected editPocket(a: Account, p: Pocket) { this.done(this.dialog.open(PocketDialog, { data: { pocket: p, accounts: [a] } })); }
  protected move(account: Account, pocket: Pocket, mode: 'deposit' | 'withdraw') { this.done(this.dialog.open(PocketMoveDialog, { data: { account, pocket, mode } })); }
  protected history(p: Pocket) { this.dialog.open(PocketHistoryDialog, { data: p }); }

  protected async removePocket(p: Pocket) {
    if (!(await confirm(this.dialog, { title: 'pocket.deleteTitle', message: 'pocket.deleteMessage', params: { name: p.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deletePocket(p._id), 'pocket.deleted')) this.refresh.bump();
  }

  protected async archive(a: Account) {
    if (await this.notify.attempt(() => this.api.updateAccount(a._id, { archived: !a.archived }), a.archived ? 'acc.restored' : 'acc.archivedDone')) this.refresh.bump();
  }
  protected async remove(a: Account) {
    if (!(await confirm(this.dialog, { title: 'acc.deleteTitle', message: 'acc.deleteMessage', params: { name: a.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteAccount(a._id), 'acc.deleted')) this.refresh.bump();
  }
}
