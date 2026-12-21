// Listas de valores; los textos se traducen con las claves accountType.*, frequency.*, debtType.*, kind.*
export const ACCOUNT_TYPES = ['cash', 'bank', 'savings', 'wallet', 'investment'] as const;
export const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'bimonthly', 'yearly'] as const;
export const DEBT_TYPES = ['credit_card', 'credit_line', 'loan', 'mortgage', 'vehicle', 'personal', 'store', 'other'] as const;

export const ACCOUNT_ICONS: Record<string, string> = {
  cash: 'payments', bank: 'account_balance', savings: 'savings', wallet: 'account_balance_wallet', investment: 'trending_up',
};
export const DEBT_ICONS: Record<string, string> = {
  credit_card: 'credit_card', credit_line: 'account_balance_wallet', loan: 'request_quote', mortgage: 'home', vehicle: 'directions_car', personal: 'person', store: 'storefront', other: 'receipt_long',
};
