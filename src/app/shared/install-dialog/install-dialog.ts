import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { PwaInstall } from '../../core/services/pwa';

/** Pasos para instalar según el dispositivo/navegador (claves de traducción). */
const STEPS: Record<string, string[]> = {
  ios: ['pwa.ios1', 'pwa.ios2', 'pwa.ios3'],
  android: ['pwa.android1', 'pwa.android2', 'pwa.android3'],
  chromium: ['pwa.desktop1', 'pwa.desktop2'],
  'safari-mac': ['pwa.safariMac1'],
  firefox: ['pwa.firefox'],
};

@Component({
  selector: 'app-install-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatIcon, TranslatePipe],
  templateUrl: './install-dialog.html',
  styleUrl: './install-dialog.scss',
})
export class InstallDialog {
  protected readonly pwa = inject(PwaInstall);
  protected readonly ref = inject(MatDialogRef<InstallDialog>);
  protected readonly steps = STEPS[this.pwa.platform];

  protected async install() {
    if (await this.pwa.install()) this.ref.close();
  }
}
