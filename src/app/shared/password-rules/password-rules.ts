import { Component, computed, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { passwordChecks } from '../../core/utils/password';

/** Requisitos de la contraseña con círculo (check al cumplirse) y avisos de secuencias (solo si se incumplen). */
@Component({
  selector: 'app-password-rules',
  imports: [MatIcon, TranslatePipe],
  templateUrl: './password-rules.html',
  styleUrl: './password-rules.scss',
})
export class PasswordRules {
  readonly password = input('');
  private readonly checks = computed(() => passwordChecks(this.password()));
  protected readonly rules = computed(() => {
    const c = this.checks();
    return [
      { key: 'pw.length', ok: c.length }, { key: 'pw.upper', ok: c.upper }, { key: 'pw.lower', ok: c.lower },
      { key: 'pw.digit', ok: c.digit }, { key: 'pw.special', ok: c.special },
    ];
  });
  protected readonly warnings = computed(() => {
    const c = this.checks();
    return [!c.noNumericRun && 'pw.warnNumeric', !c.noAlphaRun && 'pw.warnAlpha', !c.noCharRun && 'pw.warnChars'].filter((m): m is string => !!m);
  });
}
