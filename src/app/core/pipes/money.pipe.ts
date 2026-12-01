import { formatCurrency, getCurrencySymbol } from '@angular/common';
import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n } from '../i18n/i18n';

/** `{{ valor | money }}` → con la moneda y el formato del idioma activo (ej. $ 1.250.000 · $1,250,000 · R$ 1.250.000). */
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(v: number | null | undefined): string {
    const n = v ?? 0;
    const locale = this.i18n.locale();
    const code = this.i18n.currency();
    return formatCurrency(n, locale, getCurrencySymbol(code, 'narrow', locale), code, Number.isInteger(n) ? '1.0-0' : '1.2-2');
  }
}
