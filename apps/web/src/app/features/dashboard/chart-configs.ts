import type { ChartConfiguration } from 'chart.js';
import type { CategorySales, RevenuePoint, StatusCount } from '../../core/models';
import { fmt } from '../../shared/format';

export const BRAND = '#14a38b';
export const PALETTE = ['#14a38b', '#6366f1', '#f59e0b', '#ec4899', '#0ea5e9', '#84cc16'];
export const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  paid: '#0ea5e9',
  shipped: '#8b5cf6',
  delivered: '#10b981',
  cancelled: '#94a3b8',
  refunded: '#f43f5e',
};

const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function revenueChart(points: RevenuePoint[]): ChartConfiguration<'line'> {
  return {
    type: 'line',
    data: {
      labels: points.map((p) => shortDate.format(new Date(p.date))),
      datasets: [
        {
          label: 'This period',
          data: points.map((p) => p.revenue),
          borderColor: BRAND,
          backgroundColor: 'rgba(20,163,139,0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 2,
        },
        {
          label: 'Previous period',
          data: points.map((p) => p.previousRevenue),
          borderColor: '#94a3b8',
          borderDash: [4, 4],
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 1.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 6 } },
        tooltip: {
          callbacks: { label: (c) => `${c.dataset.label}: ${fmt.money(c.parsed.y ?? 0)}` },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
        y: { beginAtZero: true, ticks: { callback: (v) => fmt.compactMoney(Number(v)) } },
      },
    },
  };
}

export function categoryChart(rows: CategorySales[]): ChartConfiguration<'doughnut'> {
  return {
    type: 'doughnut',
    data: {
      labels: rows.map((r) => r.category),
      datasets: [{ data: rows.map((r) => r.revenue), backgroundColor: PALETTE, borderWidth: 0 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 6 } },
        tooltip: { callbacks: { label: (c) => `${c.label}: ${fmt.money(Number(c.raw))}` } },
      },
    },
  };
}

export function statusChart(rows: StatusCount[]): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: {
      labels: rows.map((r) => r.status[0].toUpperCase() + r.status.slice(1)),
      datasets: [
        {
          label: 'Orders',
          data: rows.map((r) => r.count),
          backgroundColor: rows.map((r) => STATUS_COLORS[r.status]),
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, grid: { display: false } },
        y: { grid: { display: false } },
      },
    },
  };
}
