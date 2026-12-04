import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { AppLock } from '../../core/services/app-lock';
import { Auth } from '../../core/services/auth';

/** Cubre toda la app hasta que la persona se identifique con Face ID / huella. */
@Component({
  selector: 'app-lock-screen',
  imports: [MatButton, MatIcon, TranslatePipe],
  templateUrl: './lock-screen.html',
  styleUrl: './lock-screen.scss',
})
export class LockScreen {
  protected readonly lock = inject(AppLock);
  protected readonly auth = inject(Auth);
  protected readonly failed = signal(false);

  constructor() {
    // Intenta pedir la biometría apenas aparece; si el navegador exige un toque (iOS), queda el botón.
    effect(() => {
      if (this.lock.locked()) untracked(() => { this.failed.set(false); this.lock.unlock(); });
    });
  }

  protected async unlock() {
    this.failed.set(!(await this.lock.unlock()));
  }
}
