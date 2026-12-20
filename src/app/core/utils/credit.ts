import { Debt } from '../models/models';

/** Tarjetas con las que se puede pagar: las de crédito que no están canceladas. */
export const usableCards = (debts: Debt[]): Debt[] => debts.filter((d) => d.type === 'credit_card' && d.status !== 'closed');

/** Tarjeta vigente sin nada por pagar. */
export const cardUpToDate = (d: Pick<Debt, 'type' | 'status' | 'currentBalance'>): boolean =>
  d.type === 'credit_card' && d.status === 'active' && d.currentBalance <= 0;

/** % del cupo de una tarjeta que ya está usado (0–100). 0 si no tiene cupo definido. */
export function creditUsedPct(d: Pick<Debt, 'creditLimit' | 'currentBalance'>): number {
  if (!d.creditLimit) return d.creditLimit === 0 && d.currentBalance > 0 ? 100 : 0;
  return Math.min(100, Math.max(0, (d.currentBalance / d.creditLimit) * 100));
}
