/**
 * Compras a cuotas con tarjeta (como en el backend, `finanzas/src/common/utils/installments.ts`):
 * capital fijo (valor / cuotas) más interés mensual sobre lo que falta; la cuota baja mes a mes.
 */
export const MAX_INSTALLMENTS = 48;

/** Tasa mensual equivalente a una efectiva anual (EA) en %. */
export const monthlyRateFromEA = (eaPercent: number): number => (eaPercent > 0 ? Math.pow(1 + eaPercent / 100, 1 / 12) - 1 : 0);

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface InstallmentPlan { amount: number; installments: number; withInterest: boolean; rateEA: number; }

/** Primera y última cuota, intereses totales y total a pagar. */
export function installmentSummary(p: InstallmentPlan) {
  const n = Math.max(1, Math.round(p.installments));
  const r = p.withInterest && n > 1 ? monthlyRateFromEA(p.rateEA) : 0;
  const capital = p.amount / n;
  return {
    installments: n,
    firstInstallment: r2(capital + p.amount * r),
    lastInstallment: r2(capital + capital * r),
    totalInterest: r2((r * p.amount * (n + 1)) / 2),
    total: r2(p.amount + (r * p.amount * (n + 1)) / 2),
  };
}
