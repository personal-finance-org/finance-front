import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

/** Todos los textos son claves de traducción; `params` se interpola en título y mensaje. */
export interface ConfirmData { title: string; message: string; params?: Record<string, unknown>; confirm?: string; danger?: boolean; }

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, TranslatePipe],
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<ConfirmDialog>);
}

export async function confirm(dialog: MatDialog, data: ConfirmData): Promise<boolean> {
  return !!(await firstValueFrom(dialog.open(ConfirmDialog, { data, width: '420px' }).afterClosed()));
}
