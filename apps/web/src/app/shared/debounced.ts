import { effect, type Signal, signal, untracked } from '@angular/core';

/** Read-only signal that follows `source` after it has been stable for `ms`. Call in an injection context. */
export function debounced<T>(source: Signal<T>, ms = 300): Signal<T> {
  const out = signal(untracked(source));
  effect((onCleanup) => {
    const value = source();
    const id = setTimeout(() => out.set(value), ms);
    onCleanup(() => clearTimeout(id));
  });
  return out.asReadonly();
}
