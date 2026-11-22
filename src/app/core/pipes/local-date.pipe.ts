import { formatDate } from '@angular/common';
import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n } from '../i18n/i18n';

/** `{{ fecha | ldate: 'd MMM y' }}` → fecha en el idioma activo. */
@Pipe({ name: 'ldate', pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(v: string | Date | null | undefined, format = 'mediumDate'): string {
    return v ? formatDate(v, format, this.i18n.locale()) : '';
  }
}
