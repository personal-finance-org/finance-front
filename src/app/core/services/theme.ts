import { Injectable, signal } from '@angular/core';

export type ThemePref = 'light' | 'dark' | 'system';
export const THEMES: { value: ThemePref; icon: string }[] = [
  { value: 'light', icon: 'light_mode' },
  { value: 'dark', icon: 'dark_mode' },
  { value: 'system', icon: 'brightness_auto' },
];

/** Misma clave que lee el script de index.html para aplicar el tema antes de que arranque Angular. */
const KEY = 'finanzas.theme';

/** Tema claro, oscuro o el del sistema. Funciona cambiando `color-scheme`: los colores usan light-dark(). */
@Injectable({ providedIn: 'root' })
export class Theme {
  readonly pref = signal<ThemePref>(this.stored());

  constructor() { this.apply(this.pref()); }

  /** Aplica el tema y lo recuerda en este navegador. */
  use(pref: ThemePref) {
    this.pref.set(pref);
    this.apply(pref);
    try { localStorage.setItem(KEY, pref); } catch { /* sin almacenamiento */ }
  }

  private apply(pref: ThemePref) {
    document.documentElement.style.colorScheme = pref === 'system' ? 'light dark' : pref;
  }

  private stored(): ThemePref {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : 'system';
    } catch { return 'system'; }
  }
}
