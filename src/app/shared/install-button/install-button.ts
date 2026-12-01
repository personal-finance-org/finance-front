import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { PwaInstall } from '../../core/services/pwa';
import { InstallDialog } from '../install-dialog/install-dialog';

/** Botón "Instalar app": abre las instrucciones y desaparece cuando la app ya está instalada. */
@Component({
  selector: 'app-install-button',
  imports: [MatButton, MatIcon, TranslatePipe],
  templateUrl: './install-button.html',
  styleUrl: './install-button.scss',
})
export class InstallButton {
  protected readonly pwa = inject(PwaInstall);
  private readonly dialog = inject(MatDialog);
  protected open() { this.dialog.open(InstallDialog, { width: '440px' }); }
}
