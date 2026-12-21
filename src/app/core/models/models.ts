export type TxType = 'income' | 'expense' | 'transfer';
export type ExpenseKind = 'daily' | 'recurring' | 'debt_payment' | 'interest' | 'fee' | 'insurance';
export type AccountType = 'cash' | 'bank' | 'savings' | 'wallet' | 'investment';
export type Frequency = 'weekly' | 'biweekly' | 'monthly' | 'bimonthly' | 'yearly';
export type DebtType = 'credit_card' | 'credit_line' | 'loan' | 'mortgage' | 'vehicle' | 'personal' | 'store' | 'other';

export interface User { id: string; email: string; name: string; language: 'es' | 'en' | 'pt-BR' | null; currency: string; theme: 'light' | 'dark' | 'system' | null; }
/** Respuesta de GET/PATCH /users/me (documento de Mongo). */
export interface ProfileDoc { _id: string; email: string; name: string; language?: 'es' | 'en' | 'pt-BR'; currency: string; theme?: 'light' | 'dark' | 'system'; }
export interface Session { accessToken: string; user: User; }

/** Plata apartada dentro de una cuenta: no se puede gastar hasta sacarla. */
export interface Pocket { _id: string; accountId: string | Ref; name: string; balance: number; goal?: number; icon?: string; }
export interface PocketMovement { _id: string; type: 'deposit' | 'withdraw' | 'spend' | 'refund'; amount: number; date: string; balanceAfter: number; note?: string; }

/** `balance` es el saldo DISPONIBLE (lo que se puede gastar); lo apartado está en `pockets`. */
export interface Account {
  _id: string; name: string; type: AccountType; balance: number;
  allowNegative: boolean; archived: boolean; description?: string; gmfExempt?: boolean; noGmf?: boolean;
  pockets: Pocket[]; pocketsTotal: number; totalBalance: number;
  /** 4x1000 del mes (null en efectivo). En la exenta trae `limit` (350 UVT) y `remaining`. */
  gmf?: AccountGmf | null;
}
export interface AccountGmf { exempt: boolean; used: number; limit?: number; remaining?: number; tax: number; }
export interface AccountsResponse { total: number; inPockets: number; grandTotal: number; accounts: Account[]; }

export interface Category {
  _id: string; name: string; type: 'income' | 'expense'; icon?: string; color?: string; monthlyBudget?: number;
}

export interface Ref { _id: string; name: string; type?: string; icon?: string; }
export interface Transaction {
  _id: string; type: TxType; amount: number; date: string; description?: string; notes?: string;
  tags: string[]; kind?: ExpenseKind;
  /** Compras con tarjeta: cuotas (1 = contado), si llevan interés y la tasa EA usada. */
  installments?: number; installmentInterest?: boolean; installmentRateEA?: number;
  /** Vacía en compras con tarjeta de crédito (ver `cardId`). */
  accountId?: Ref; toAccountId?: Ref; categoryId?: Ref; pocketId?: Ref | null;
  /** Compra pagada con esta tarjeta de crédito. */
  cardId?: Ref & { reference?: string };
  /** Abono a esta deuda. Si es transferencia sin `toAccountId`, es un pago a tarjeta de crédito. */
  debtId?: Ref | null;
}
export interface Paginated<T> { data: T[]; meta: { total: number; page: number; limit: number; pages: number }; }

export interface TxQuery {
  page?: number; limit?: number; type?: TxType | ''; kind?: ExpenseKind | ''; accountId?: string;
  categoryId?: string; from?: string; to?: string; search?: string;
}

export type RecurringStatus = 'overdue' | 'due_soon' | 'ok' | 'paused';
export interface Recurring {
  _id: string; name: string; amount: number; frequency: Frequency; nextDueDate: string; active: boolean;
  reminderDaysBefore: number; lastPaidAt?: string; notes?: string; status: RecurringStatus;
  /** Se paga con una cuenta (y quizá un bolsillo suyo) o con una tarjeta de crédito (`cardId`). */
  accountId?: Ref; categoryId: Ref; pocketId?: Ref | null; cardId?: Ref | null;
}
export interface RecurringResponse { monthlyTotal: number; items: Recurring[]; }

export interface Debt {
  _id: string; name: string; creditor: string; reference?: string; type: DebtType;
  originalAmount: number; currentBalance: number; interestRateAnnual: number; minimumPayment: number;
  paymentDueDay?: number; status: 'active' | 'paid' | 'closed'; notes?: string; paidOffAt?: string;
  /** Solo tarjetas canceladas (status = closed). Una tarjeta en 0 sigue 'active' (al día). */
  closedAt?: string;
  /** Cuenta (y bolsillo) con la que se paga normalmente: viene elegida al abonar. */
  paymentAccountId?: string; paymentPocketId?: string;
  /** Lo que toca pagar este mes (tarjetas: cuotas de sus compras + contado del mes pasado; las demás: el mínimo). */
  paymentThisMonth: number;
  /** Solo tarjetas: desglose estimado del pago del mes y plan de cada compra a cuotas. */
  monthCapital?: number; installmentPlans?: InstallmentPlanRow[];
  /** Intereses del mes que faltan por registrar (tarjetas: estimado del extracto; préstamos: saldo × tasa mensual). */
  monthInterest?: number;
  /** Solo tarjetas: día de corte, intereses ya registrados en el periodo y el extracto que se está pagando. */
  statementDay?: number; registeredInterest?: number; statement?: CardStatement;
  /** Solo tarjetas: cuota de manejo mensual (se carga sola en cada corte). */
  handlingFee?: number;
  /** Créditos: seguro fijo mensual (va dentro de la cuota) y lo que falta pagar de él este mes. */
  insuranceMonthly?: number; monthInsurance?: number;
  /** Créditos: seguro variable (% mensual del saldo, por días) y días de intereses desde el último abono. */
  insuranceRate?: number; lastInterestDate?: string; interestDays?: number;
  /** Cupo rotativo: sus obligaciones (préstamos hijos). Obligación: el cupo al que pertenece. */
  obligations?: Debt[]; parentId?: string; startDate?: string;
  /** Solo tarjetas de crédito: cupo total y lo que queda disponible (null = sin cupo definido). */
  creditLimit?: number | null; availableCredit: number | null;
  paidAmount: number; progressPercent: number; paidThisMonth: number; minimumPaidThisMonth: boolean;
  minimumRemainingThisMonth: number; nextDueDate: string | null; estimatedMonthsToPayoff: number | null;
}
export interface DebtsResponse {
  summary: { activeDebts: number; totalOwed: number; totalMinimumPayments: number; minimumStillPendingThisMonth: number };
  items: Debt[];
}
export interface CardStatement {
  closedOn: string; dueOn: string | null; nextClosesOn: string; nextDueOn: string | null;
  /** Pago total: todo lo que se debe + intereses del periodo. */
  total: number;
  /** Compras del periodo abierto (van en el próximo extracto). */
  openPurchases: number;
}
export interface InstallmentPlanRow {
  transactionId: string; description: string; date: string; amount: number; installments: number; withInterest: boolean; rateEA: number;
  current: number; dueThisMonth: boolean; installment: number; installmentInterest: number; remaining: number;
}
export interface DebtPayment {
  _id: string; kind?: 'payment' | 'charge'; amount: number; date: string; balanceAfter: number; coversMinimum: boolean; note?: string;
  accountId?: Ref; pocketId?: Ref | null;
  /** Préstamos: parte del abono que fue intereses. */
  interestPortion?: number;
  /** Créditos con seguro: parte del abono que fue seguro. */
  insurancePortion?: number;
}

export interface CategoryTotal { categoryId: string; name: string; icon?: string; total: number; count: number; percent: number; }
export interface BudgetRow { categoryId: string; name: string; budget: number; spent: number; remaining: number; percentUsed: number; exceeded: boolean; }
export interface MonthlyReport {
  month: string; income: number; expense: number; net: number; savingsRatePercent: number | null;
  previousMonth: { income: number; expense: number; expenseChangePercent: number | null };
  expenseByKind: { kind: ExpenseKind; total: number; count: number }[];
  expenseByCategory: CategoryTotal[]; incomeByCategory: CategoryTotal[];
  byAccount: { accountId: string; name: string; income: number; expense: number; transfersOut: number }[];
  budgets: BudgetRow[];
  daily: { date: string; income: number; expense: number; net: number; cumulativeNet: number }[];
}
export interface HistoryReport {
  series: { month: string; income: number; expense: number; net: number }[];
  averages: { income: number; expense: number };
}
export interface NetWorth {
  assets: number; available: number; inPockets: number; liabilities: number; netWorth: number;
  accounts: { id: string; name: string; type: string; balance: number; inPockets: number; total: number; pockets: { id: string; name: string; icon?: string; balance: number; goal?: number }[] }[];
  debts: { id: string; name: string; creditor: string; balance: number }[];
}
export interface Dashboard {
  month: { month: string; income: number; expense: number; net: number; savingsRatePercent: number | null };
  topExpenseCategories: CategoryTotal[];
  budgetsExceeded: BudgetRow[];
  netWorth: NetWorth;
  upcomingRecurringExpenses: { id: string; name: string; amount: number; nextDueDate: string }[];
  debtsTotal: number; debtsMinimumTotal: number;
}

// pronóstico mensual
export type ForecastSource = 'recurring' | 'debt' | 'budget' | 'category';
/** Un pago del mes que cuenta para un concepto (movimiento o abono a deuda). */
export interface ForecastPayment { _id: string; date: string; amount: number; description?: string; recurringId?: string }
export type ForecastStatus = 'pending' | 'partial' | 'done' | 'untracked';
export interface ForecastItem {
  /** Esperado del mes: el del origen si es vivo; el guardado si es manual o no tiene origen. */
  _id: string; type: 'income' | 'expense'; name: string; amount: number; notes?: string;
  /** Lo que tiene guardado el concepto (el valor de los manuales). */
  savedAmount: number;
  /** Con origen y sin valor manual: el esperado de cada mes sale del origen. */
  live: boolean;
  /** Con origen y con el valor fijado por el usuario. */
  manual: boolean;
  categoryId?: string; category: Ref | null;
  /** "YYYY-MM" si es solo de un mes; null si es fija (todos los meses). */
  month: string | null; startMonth: string; fixed: boolean;
  source?: ForecastSource; sourceId?: string;
  /** Lo real del mes (null = no se puede medir: sin categoría ni origen). */
  actual: number | null; remaining: number; status: ForecastStatus;
  /** Solo manuales con origen: lo que diría el origen este mes, si es distinto del valor fijado. */
  sourceAmount: number | null;
  /** Pagos del mes que suman a `actual`. */
  payments: ForecastPayment[];
  /** Solo conceptos de categoría: los gastos frecuentes que lo componen y lo pagado de cada uno. */
  recurring: { _id: string; name: string; frequency: string; amount: number; paid: number; status: ForecastStatus }[];
}
export interface ForecastSuggestion {
  source: ForecastSource; sourceId: string; name: string; amount: number; type: 'income' | 'expense';
  categoryId?: string; categoryName?: string; categoryIcon?: string; detail?: string;
  /** Solo sugerencias de categoría: los gastos frecuentes que suma. */
  recurring?: { name: string; amount: number; frequency: string }[];
}
export interface ForecastUnplanned { categoryId: string | null; name: string | null; icon?: string; actual: number; payments: ForecastPayment[]; }
export interface ForecastCategoryRow {
  categoryId: string | null; name: string | null; icon?: string;
  forecast: number; actual: number; difference: number; unplanned: boolean;
}
export interface Forecast {
  month: string;
  summary: {
    expectedExpense: number; expectedIncome: number; expectedNet: number;
    actualExpense: number; actualIncome: number; pendingExpense: number; leftToSpend: number; unplannedExpense: number;
    averageExpense: number; averageIncome: number; averageMonths: number;
  };
  items: ForecastItem[];
  /** Categorías con gasto este mes que no están en el pronóstico (categoryId null = sin categoría). */
  unplanned: ForecastUnplanned[];
  suggestions: ForecastSuggestion[];
  byCategory: ForecastCategoryRow[];
}
