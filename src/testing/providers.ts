import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { EnvironmentProviders, Provider } from '@angular/core';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';

/** Proveedores base para probar páginas: HTTP simulado, router vacío y i18n. */
export function provideTestBase(): (Provider | EnvironmentProviders)[] {
  return [
    provideHttpClient(),
    provideHttpClientTesting(),
    provideRouter([]),
    provideTranslateService(),
    { provide: MAT_DATE_LOCALE, useValue: 'es-CO' },
    provideNativeDateAdapter(),
  ];
}

/** Proveedores para probar diálogos de Material: `MatDialogRef` simulado y los datos de entrada. */
export function provideTestDialog(data: unknown = null): (Provider | EnvironmentProviders)[] {
  return [
    ...provideTestBase(),
    { provide: MatDialogRef, useValue: { close: () => undefined } },
    { provide: MAT_DIALOG_DATA, useValue: data },
  ];
}

registerLocaleData(localeEsCo);

// jsdom no implementa matchMedia (lo usan PWA/tema).
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
      onchange: null,
    }) as MediaQueryList;
}
