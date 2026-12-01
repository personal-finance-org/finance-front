import { Component, inject } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { TranslatePipe } from '@ngx-translate/core';
import { Loading } from '../../core/services/loading';

/** Loader global: aparece mientras haya peticiones a la API en curso. */
@Component({
  selector: 'app-global-loader',
  imports: [MatProgressSpinner, TranslatePipe],
  templateUrl: './global-loader.html',
  styleUrl: './global-loader.scss',
})
export class GlobalLoader {
  protected readonly loading = inject(Loading);
}
