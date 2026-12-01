import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, effect, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { TranslateService } from '@ngx-translate/core';
import { filter } from 'rxjs';
import { AppLock } from './core/services/app-lock';
import { GlobalLoader } from './shared/global-loader/global-loader';
import { LockScreen } from './shared/lock-screen/lock-screen';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobalLoader, LockScreen],
  templateUrl: './app.html',
})
export class App {
  protected readonly lock = inject(AppLock);

  constructor() {
    // Con la app bloqueada, los diálogos abiertos (viven fuera de app-root) tampoco reciben foco ni clics.
    const overlay = inject(OverlayContainer);
    effect(() => { overlay.getContainerElement().inert = this.lock.locked(); });

    const snack = inject(MatSnackBar);
    const t = inject(TranslateService);
    // Cuando el service worker descarga una versión nueva, avisa y deja recargar con un clic.
    inject(SwUpdate).versionUpdates
      .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
      .subscribe(() => snack.open(t.instant('pwa.updateAvailable'), t.instant('pwa.reload')).onAction().subscribe(() => location.reload()));
  }
}
