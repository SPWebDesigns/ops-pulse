import { HttpParams } from '@angular/common/http';

/** Builds HttpParams, skipping empty values so URLs stay clean. */
export function toParams(
  values: Record<string, string | number | boolean | null | undefined>,
): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '' && value !== false) {
      params = params.set(key, String(value));
    }
  }
  return params;
}
