import { Account, Recurring } from '../models/models';

/**
 * Origen de un pago: una cuenta ("a:ID"), un bolsillo de esa cuenta ("p:ID") o una tarjeta de crédito ("c:ID").
 * NO_SOURCE = la persona eligió "ninguna cuenta"; vacío = todavía no eligió.
 * Se usa como valor de los selectores para distinguir cuenta de bolsillo con un solo campo.
 */
/** Valor de la opción "No descontar de ninguna cuenta" (distinto de vacío, que es "sin elegir"). */
export const NO_SOURCE = 'none';
export const accountSource = (accountId: string) => `a:${accountId}`;
export const pocketSource = (pocketId: string) => `p:${pocketId}`;

export interface ParsedSource { accountId: string; pocketId?: string; }

export function parseSource(value: string, accounts: Account[]): ParsedSource | null {
  if (value.startsWith('a:')) return { accountId: value.slice(2) };
  if (value.startsWith('p:')) {
    const pocketId = value.slice(2);
    const acc = accounts.find((a) => a.pockets.some((p) => p._id === pocketId));
    return acc ? { accountId: acc._id, pocketId } : null;
  }
  return null;
}

/** Tarjeta de crédito como origen de un gasto ("c:ID"; el ID es el de la deuda). */
export const cardSource = (debtId: string) => `c:${debtId}`;
export const cardIdOf = (value: string): string | null => (value.startsWith('c:') ? value.slice(2) : null);

/** Origen habitual de un gasto frecuente: su tarjeta, su bolsillo o su cuenta. */
export function recurringSource(r: Pick<Recurring, 'cardId' | 'pocketId' | 'accountId'>): string {
  if (r.cardId) return cardSource(r.cardId._id);
  if (r.pocketId) return pocketSource(r.pocketId._id);
  return r.accountId ? accountSource(r.accountId._id) : '';
}

/** Origen de pago habitual de una deuda ("" si no tiene). */
export function debtPaymentSource(d: { paymentAccountId?: string; paymentPocketId?: string }): string {
  if (d.paymentPocketId) return pocketSource(d.paymentPocketId);
  return d.paymentAccountId ? accountSource(d.paymentAccountId) : '';
}

/** Campos de origen para la API: `cardId`, o `accountId` (+ `pocketId`). */
export function sourceBody(value: string, accounts: Account[]): { cardId?: string; accountId?: string; pocketId?: string } | null {
  const cardId = cardIdOf(value);
  if (cardId) return { cardId };
  const src = parseSource(value, accounts);
  return src ? { accountId: src.accountId, pocketId: src.pocketId } : null;
}
