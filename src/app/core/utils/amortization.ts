import { monthlyRateFromEA } from './installments';

/**
 * Tabla de amortización de un préstamo con cuota fija: cada mes el interés es saldo × tasa mensual (de la EA)
 * y el resto de la cuota baja el capital. La última cuota es solo lo que falta.
 */
export interface AmortizationRow { month: number; payment: number; interest: number; capital: number; balance: number; }
export interface AmortizationPlan { rows: AmortizationRow[]; months: number; totalInterest: number; totalPaid: number; neverPaid: boolean; }

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const MAX_MONTHS = 600; // 50 años: más que eso, la cuota no alcanza en la práctica

export function amortization(balance: number, rateEA: number, payment: number): AmortizationPlan {
  const r = monthlyRateFromEA(rateEA);
  const rows: AmortizationRow[] = [];
  let left = balance;
  // si la cuota no cubre ni los intereses del primer mes, nunca se termina de pagar
  if (balance <= 0 || payment <= 0 || payment <= balance * r) {
    return { rows, months: 0, totalInterest: 0, totalPaid: 0, neverPaid: balance > 0 };
  }
  let totalInterest = 0;
  for (let m = 1; left > 0.005 && m <= MAX_MONTHS; m++) {
    const interest = left * r;
    const pay = Math.min(payment, left + interest);
    const capital = pay - interest;
    left = Math.max(0, left - capital);
    totalInterest += interest;
    rows.push({ month: m, payment: r2(pay), interest: r2(interest), capital: r2(capital), balance: r2(left) });
  }
  return { rows, months: rows.length, totalInterest: r2(totalInterest), totalPaid: r2(balance + totalInterest), neverPaid: false };
}

/**
 * Cuota fija de un crédito (sistema francés, el de los bancos en Colombia): P · r / (1 − (1 + r)^−n),
 * con r la tasa mensual equivalente a la EA. Sin interés, P / n. null si faltan datos.
 */
export function fixedPayment(amount: number, rateEA: number, months: number): number | null {
  if (!(amount > 0) || !(months >= 1)) return null;
  const n = Math.round(months);
  const r = monthlyRateFromEA(rateEA);
  const pay = r === 0 ? amount / n : (amount * r) / (1 - Math.pow(1 + r, -n));
  return Math.round(pay); // en pesos, como la cobra el banco
}

/** Qué pasa si hoy se abona `extra` a capital (con la misma cuota): meses e intereses que se ahorran. */
export function extraPaymentSavings(balance: number, rateEA: number, payment: number, extra: number) {
  const base = amortization(balance, rateEA, payment);
  const withExtra = amortization(Math.max(0, balance - extra), rateEA, payment);
  return {
    base,
    withExtra,
    monthsSaved: base.neverPaid ? null : Math.max(0, base.months - withExtra.months),
    interestSaved: base.neverPaid ? null : r2(Math.max(0, base.totalInterest - withExtra.totalInterest)),
  };
}
