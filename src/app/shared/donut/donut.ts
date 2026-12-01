import { PALETTE } from '../charts/chart-palette';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MoneyPipe } from '../../core/pipes/money.pipe';

export interface Slice { label: string; value: number; icon?: string; }

/** Dona SVG con leyenda. */
@Component({
  selector: 'app-donut',
  imports: [MoneyPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './donut.html',
  styleUrl: './donut.scss',
})
export class Donut {
  readonly slices = input.required<Slice[]>();
  readonly centerLabel = input('');
  protected readonly total = computed(() => this.slices().reduce((s, x) => s + x.value, 0));
  protected readonly arcs = computed(() => {
    const total = this.total() || 1;
    const C = 2 * Math.PI * 46;
    let acc = 0;
    return this.slices().map((s, i) => {
      const len = (s.value / total) * C;
      const arc = { ...s, color: PALETTE[i % PALETTE.length], dash: `${Math.max(len - 1.5, 0)} ${C}`, offset: -acc, pct: Math.round((s.value / total) * 100) };
      acc += len;
      return arc;
    });
  });
}
