import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  type ChartConfiguration,
  type ChartType,
  DoughnutController,
  ArcElement,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { ThemeService } from '../core/theme.service';

// Register only what we use: keeps the bundle small vs `chart.js/auto`.
Chart.register(
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Filler,
  Legend,
  Tooltip,
);

/**
 * Thin, signal-driven wrapper around Chart.js. Data changes update the
 * existing chart in place (animated) instead of re-creating it.
 */
@Component({
  selector: 'app-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block' },
  template: `<canvas #canvas [attr.aria-label]="label()" role="img"></canvas>`,
})
export class ChartComponent {
  readonly config = input.required<ChartConfiguration>();
  readonly label = input.required<string>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly theme = inject(ThemeService);
  private chart?: Chart;
  private type?: ChartType;

  constructor() {
    effect(() => {
      const config = this.config();
      const dark = this.theme.theme() === 'dark';
      Chart.defaults.color = dark ? '#94a3b8' : '#64748b';
      Chart.defaults.borderColor = dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
      Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;

      if (!this.chart || this.type !== config.type) {
        this.chart?.destroy();
        this.chart = new Chart(this.canvas().nativeElement, config);
        this.type = config.type;
      } else {
        this.chart.data = config.data;
        this.chart.options = config.options ?? {};
        this.chart.update();
      }
    });
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }
}
