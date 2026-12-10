import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSlideToggle, MatSlideToggleChange } from '@angular/material/slide-toggle';
import { TranslatePipe } from '@ngx-translate/core';
import { AppLock, LOCK_TIMEOUTS, LockTimeout } from '../../core/services/app-lock';
import { Auth } from '../../core/services/auth';
import { CURRENCIES, I18n, LANGS } from '../../core/i18n/i18n';
import { Notify } from '../../core/services/notify';
import { Theme, ThemePref, THEMES } from '../../core/services/theme';
import { strongPassword } from '../../core/utils/password';
import { PasswordRules } from '../../shared/password-rules/password-rules';

const sameAsNew = (g: AbstractControl): ValidationErrors | null =>
  g.get('newPassword')?.value === g.get('confirm')?.value ? null : { mismatch: true };

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatHint, MatSuffix, MatInput, MatSelect, MatOption, MatSlideToggle, MatButton, MatButtonToggleGroup, MatButtonToggle, MatIcon, TranslatePipe, PasswordRules],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class ProfilePage {
  protected readonly auth = inject(Auth);
  protected readonly i18n = inject(I18n);
  protected readonly lock = inject(AppLock);
  protected readonly lockTimeouts = LOCK_TIMEOUTS;
  private readonly notify = inject(Notify);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly langs = LANGS;
  protected readonly theme = inject(Theme);
  protected readonly themes = THEMES;

  /** Monedas con su nombre en el idioma activo (ej. "COP · peso colombiano"). */
  protected readonly currencies = computed(() => {
    const names = new Intl.DisplayNames(this.i18n.locale(), { type: 'currency' });
    return CURRENCIES.map((code) => ({ code, name: names.of(code) ?? code }));
  });

  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal('');
  protected readonly show = signal(false);

  protected readonly profileForm = this.fb.group({ name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]] });

  protected readonly passwordForm = this.fb.group(
    { currentPassword: ['', Validators.required], newPassword: ['', [Validators.required, strongPassword]], confirm: ['', Validators.required] },
    { validators: sameAsNew },
  );
  protected readonly newPw = toSignal(this.passwordForm.controls.newPassword.valueChanges, { initialValue: '' });

  protected async saveProfile() {
    this.savingProfile.set(true);
    const ok = await this.notify.attempt(() => this.auth.updateProfile({ name: this.profileForm.getRawValue().name.trim() }), 'profile.saved');
    this.savingProfile.set(false);
    if (ok) this.profileForm.markAsPristine();
  }

  /** El idioma se guarda en el perfil y se aplica al instante. */
  protected async changeLanguage(language: string) {
    await this.notify.attempt(() => this.auth.updateProfile({ language }), 'profile.saved');
  }

  /** Se aplica al instante y se guarda en el perfil para los demás dispositivos. */
  protected async changeTheme(theme: ThemePref) {
    this.theme.use(theme);
    await this.notify.attempt(() => this.auth.updateProfile({ theme }), 'profile.saved');
  }

  protected async changeCurrency(currency: string) {
    await this.notify.attempt(() => this.auth.updateProfile({ currency }), 'profile.saved');
  }

  /** Activar o desactivar pide la biometría; si se cancela, el interruptor vuelve a su estado. */
  protected async toggleLock(e: MatSlideToggleChange) {
    const ok = e.checked ? await this.lock.enable() : await this.lock.disable();
    if (ok) this.notify.info(e.checked ? 'lock.enabled' : 'lock.disabled');
    else { e.source.checked = this.lock.enabled(); this.notify.info('lock.cancelled'); }
  }

  protected changeLockTimeout(t: LockTimeout) {
    this.lock.setTimeout(t);
    this.notify.info('profile.saved');
  }

  protected async savePassword() {
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.passwordError.set('');
    this.savingPassword.set(true);
    try {
      await this.auth.changePassword(currentPassword, newPassword);
      this.notify.info('profile.passwordChanged');
      this.passwordForm.reset({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (e) {
      this.passwordError.set(this.notify.message(e));
    } finally {
      this.savingPassword.set(false);
    }
  }
}
