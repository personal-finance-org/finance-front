import { Debt } from '../models/models';

/** % del cupo de una tarjeta que ya está usado (0–100). 0 si no tiene cupo definido. */
export function creditUsedPct(d: Pick<Debt, 'creditLimit' | 'currentBalance'>): number {
  if (!d.creditLimit) return d.creditLimit === 0 && d.currentBalance > 0 ? 100 : 0;
  return Math.min(100, Math.max(0, (d.currentBalance / d.creditLimit) * 100));
}
