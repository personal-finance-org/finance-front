import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Api } from '../../core/services/api';
import { DEBT_ICONS } from '../../core/utils/constants';
import { cardUpToDate, creditUsedPct } from '../../core/utils/credit';
import { amortization, extraPaymentSavings } from '../../core/utils/amortization';
import { InterestDialog } from '../interest-dialog/interest-dialog';
import { DrawDialog } from '../draw-dialog/draw-dialog';
import { LinePaymentDialog } from '../line-payment-dialog/line-payment-dialog';
import { MoneyInput } from '../../shared/money-input/money-input';
import { FormsModule } from '@angular/forms';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { LocalDatePipe } from '../../core/pipes/local-date.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { Debt, DebtPayment } from '../../core/models/models';
import { Notify } from '../../core/services/notify';
import { Refresh } from '../../core/services/refresh';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { ChargeDialog } from '../charge-dialog/charge-dialog';
import { DebtDialog } from '../debt-dialog/debt-dialog';
import { openPay, PaymentDialog } from '../payment-dialog/payment-dialog';

@Component({
  selector: 'app-debt-detail',
  imports: [LocalDatePipe, RouterLink, MoneyPipe, MatIcon, MatButton, MatIconButton, MoneyInput, FormsModule, MatFormField, MatLabel, MatPrefix, MatInput, TranslatePipe],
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
  protected readonly usedPct = creditUsedPct;
  protected readonly upToDate = cardUpToDate;
  /** Préstamos con tasa y cuota: tabla de amortización (con la cuota actual) y simulador de abono extra. */
  protected readonly plan = computed(() => {
    const d = this.debt();
    if (!d || d.type === 'credit_card' || d.status !== 'active' || !d.interestRateAnnual || !d.minimumPayment || d.currentBalance <= 0) return null;
    return amortization(d.currentBalance, d.interestRateAnnual, this.payWithoutInsurance(d));
  });
  protected readonly showAllRows = signal(false);
  protected readonly extra = signal<number | null>(null);
  protected readonly savings = computed(() => {
    const d = this.debt();
    const extra = Number(this.extra() || 0);
    if (!this.plan() || !d || extra <= 0) return null;
    return extraPaymentSavings(d.currentBalance, d.interestRateAnnual, this.payWithoutInsurance(d), Math.min(extra, d.currentBalance));
  });
  /** La cuota incluye el seguro fijo, que no paga ni capital ni intereses. */
  private payWithoutInsurance(d: Debt) { return Math.max(0, d.minimumPayment - (d.insuranceMonthly ?? 0)); }
  protected readonly debt = signal<Debt | null>(null);
  protected readonly payments = signal<DebtPayment[]>([]);

  constructor() { effect(() => { this.refresh.version(); this.id(); untracked(() => this.load()); }); }

  private async load() {
    const [d, p] = await Promise.all([this.api.debt(this.id()), this.api.debtPayments(this.id())]);
    this.debt.set(d); this.payments.set(p.data);
  }

  protected pay(d: Debt) { this.dialog.open(PaymentDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  /** Registrar los intereses que cobró el banco en la tarjeta. */
  protected interest(d: Debt) { this.dialog.open(InterestDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  /** Cupo rotativo: nuevo desembolso o registrar una obligación que ya existía. */
  protected draw(d: Debt) { this.dialog.open(DrawDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  /** Cupo rotativo: pagar el mes por obligación. */
  protected payLine(d: Debt) { this.dialog.open(LinePaymentDialog, { data: d, maxWidth: '760px', width: '95vw' }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected charge(d: Debt) { this.dialog.open(ChargeDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }
  protected edit(d: Debt) { this.dialog.open(DebtDialog, { data: d }).afterClosed().subscribe((ok) => ok && this.refresh.bump()); }

  /** "Pagar": abre el diálogo con el mínimo ya cargado (si tiene); el valor se puede cambiar. */
  protected payMin(d: Debt) { openPay(this.dialog, d).subscribe((ok) => ok && this.refresh.bump()); }

  protected async removePayment(p: DebtPayment) {
    const isCharge = p.kind === 'charge';
    const ok = await confirm(this.dialog, isCharge
      ? { title: 'debt.deleteChargeTitle', message: 'debt.deleteChargeMessage', confirm: 'common.delete', danger: true }
      : { title: 'debt.deletePaymentTitle', message: 'debt.deletePaymentMessage', confirm: 'common.delete', danger: true });
    if (!ok) return;
    if (await this.notify.attempt(() => this.api.deleteDebtPayment(this.id(), p._id), isCharge ? 'debt.chargeDeleted' : 'debt.paymentDeleted')) this.refresh.bump();
  }

  /** Cancelar (cuando se cancela en el banco; debe estar en 0) o reactivar una tarjeta. */
  protected async setClosed(d: Debt, closed: boolean) {
    if (closed && !(await confirm(this.dialog, { title: 'debt.closeTitle', message: 'debt.closeMessage', params: { name: d.name }, confirm: 'debt.closeCard' }))) return;
    if (await this.notify.attempt(() => this.api.updateDebt(d._id, { closed }), closed ? 'debt.cardClosed' : 'debt.cardReopened')) this.refresh.bump();
  }

  protected async remove(d: Debt) {
    if (!(await confirm(this.dialog, { title: 'debt.deleteTitle', message: 'debt.deleteMessage', params: { name: d.name }, confirm: 'common.delete', danger: true }))) return;
    if (await this.notify.attempt(() => this.api.deleteDebt(d._id), 'debt.deleted')) { this.refresh.bump(); this.router.navigateByUrl('/deudas'); }
  }
}
