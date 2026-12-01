import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Auth } from '../../core/services/auth';
import { I18n, LANGS, Lang } from '../../core/i18n/i18n';
import { Notify } from '../../core/services/notify';
import { passwordChecks, strongPassword } from '../../core/utils/password';
import { InstallButton } from '../../shared/install-button/install-button';
import { PasswordRules } from '../../shared/password-rules/password-rules';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatButton, MatIcon, MatSuffix, TranslatePipe, PasswordRules, InstallButton],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginPage {
  private readonly auth = inject(Auth);
  private readonly notify = inject(Notify);
  private readonly tr = inject(TranslateService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly i18n = inject(I18n);
  protected readonly langs = LANGS;
  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly show = signal(false);

  protected readonly form = this.fb.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  protected readonly pw = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  private readonly weak = computed(() => this.mode() === 'register' && !Object.values(passwordChecks(this.pw())).every(Boolean));

  protected setLang(l: Lang) { this.i18n.use(l); }

  protected toggle() {
    this.mode.update((m) => (m === 'login' ? 'register' : 'login'));
    this.error.set('');
    this.form.controls.name.setValidators(this.mode() === 'register' ? [Validators.required, Validators.minLength(2)] : []);
    this.form.controls.name.updateValueAndValidity();
    // En el registro se exige contraseña segura; al ingresar solo que no esté vacía (cuentas antiguas).
    this.form.controls.password.setValidators(this.mode() === 'register' ? [Validators.required, strongPassword] : [Validators.required]);
    this.form.controls.password.updateValueAndValidity();
  }

  protected async submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set(this.tr.instant(this.weak() ? 'auth.weakPassword' : 'auth.checkFields'));
      return;
    }
    const { name, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set('');
    try {
      if (this.mode() === 'login') await this.auth.login(email, password);
      else await this.auth.register(name, email, password);
    } catch (e) {
      this.error.set(this.notify.message(e));
    } finally {
      this.loading.set(false);
    }
  }
}
