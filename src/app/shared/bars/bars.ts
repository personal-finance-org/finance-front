import { PALETTE } from '../charts/chart-palette';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MoneyPipe } from '../../core/pipes/money.pipe';

export interface BarPoint { label: string; sub?: string; income: number; expense: number; }

/** Barras agrupadas ingresos/gastos (HTML+CSS: se adapta al ancho sin deformar textos). */
@Component({
  selector: 'app-bars',
  imports: [MoneyPipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bars.html',
  styleUrl: './bars.scss',
})
export class Bars {
  readonly points = input.required<BarPoint[]>();
  protected readonly bars = computed(() => {
    const pts = this.points();
    const max = Math.max(1, ...pts.flatMap((p) => [p.income, p.expense]));
    const every = pts.length > 16 ? Math.ceil(pts.length / 10) : 1;
    const h = (v: number) => (v > 0 ? Math.max((v / max) * 100, 1.5) : 0);
    return pts.map((p, i) => ({ ...p, hi: h(p.income), he: h(p.expense), showLabel: i % every === 0 }));
  });
}
