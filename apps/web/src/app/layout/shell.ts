import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from '../core/auth.store';
import { ThemeService } from '../core/theme.service';

const NAV = [
  {
    path: '/',
    label: 'Overview',
    icon: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  },
  { path: '/orders', label: 'Orders', icon: 'M7 4h10l1 4H6l1-4Zm-1 6h12v10H6V10Zm3 3v4m6-4v4' },
  {
    path: '/products',
    label: 'Products',
    icon: 'M21 8 12 3 3 8m18 0-9 5m9-5v8l-9 5m0-8L3 8m9 5v8M3 8v8l9 5',
  },
  {
    path: '/customers',
    label: 'Customers',
    icon: 'M16 19a4 4 0 0 0-8 0M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7 7a3 3 0 0 0-3-3m2-4a2 2 0 1 0 0-4',
  },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh">
      <aside
        class="fixed inset-y-0 left-0 z-30 w-60 -translate-x-full border-r border-slate-200 bg-white transition-transform lg:translate-x-0 dark:border-white/10 dark:bg-ink-900"
        [class.translate-x-0]="menuOpen()"
      >
        <div class="flex h-16 items-center gap-2 px-5 font-semibold text-slate-900 dark:text-white">
          <span class="grid size-7 place-items-center rounded-lg bg-brand-600 text-xs text-white"
            >OP</span
          >
          OpsPulse
        </div>
        <nav class="space-y-1 px-3" aria-label="Main">
          @for (item of nav; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-100"
              [routerLinkActiveOptions]="{ exact: item.path === '/' }"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
              (click)="menuOpen.set(false)"
            >
              <svg
                class="size-[18px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path [attr.d]="item.icon" />
              </svg>
              {{ item.label }}
            </a>
          }
        </nav>
      </aside>

      @if (menuOpen()) {
        <div class="fixed inset-0 z-20 bg-black/30 lg:hidden" (click)="menuOpen.set(false)"></div>
      }

      <div class="flex min-w-0 flex-1 flex-col lg:pl-60">
        <header
          class="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6 dark:border-white/10 dark:bg-ink-950/80"
        >
          <button class="btn-ghost lg:hidden" aria-label="Open menu" (click)="menuOpen.set(true)">
            ☰
          </button>
          <div class="flex-1"></div>
          <button
            class="btn-ghost"
            [attr.aria-label]="
              'Switch to ' + (theme.theme() === 'dark' ? 'light' : 'dark') + ' mode'
            "
            (click)="theme.toggle()"
          >
            {{ theme.theme() === 'dark' ? '☀︎' : '☾' }}
          </button>
          @if (auth.user(); as user) {
            <div class="hidden text-right sm:block">
              <p class="text-sm font-medium text-slate-900 dark:text-white">{{ user.name }}</p>
              <p class="text-xs capitalize text-slate-500" data-testid="role">{{ user.role }}</p>
            </div>
            <span
              class="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700"
            >
              {{ user.name.charAt(0) }}
            </span>
          }
          <button class="btn-ghost" (click)="auth.logout()">Sign out</button>
        </header>
        <main class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class Shell {
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);
  protected readonly nav = NAV;
  protected readonly menuOpen = signal(false);
}
