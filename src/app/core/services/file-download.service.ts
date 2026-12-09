import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { API_CONFIG } from '@core/conf/api.config';

/**
 * Downloads private files via `GET /api/files/{id}` as an authenticated Blob.
 * The Bearer header is added by authInterceptor. Never use public /uploads URLs.
 */
@Injectable({ providedIn: 'root' })
export class FileDownloadService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** 32-char hex opaque id. */
  static isValidId(id: string): boolean {
    return /^[a-f0-9]{32}$/i.test(id);
  }

  fetch(id: string): Observable<{ blob: Blob; filename: string | null }> {
    if (!FileDownloadService.isValidId(id)) {
      throw new Error('Invalid file id');
    }
    return this.http
      .get(`${API_CONFIG.BASE_URL}files/${id}`, {
        responseType: 'blob',
        observe: 'response',
        headers: { 'Cache-Control': 'no-store' },
      })
      .pipe(
        map((res: HttpResponse<Blob>) => ({
          blob: res.body as Blob,
          filename: this.filenameFrom(res.headers.get('Content-Disposition')),
        }))
      );
  }

  /** Fetches the file and triggers a browser download. */
  download(id: string, fallbackName = 'file'): Observable<void> {
    return this.fetch(id).pipe(
      tap(({ blob, filename }) => {
        if (!this.isBrowser) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename ?? fallbackName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }),
      map(() => undefined)
    );
  }

  private filenameFrom(header: string | null): string | null {
    if (!header) return null;
    const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
    if (star) {
      try {
        return decodeURIComponent(star[1]);
      } catch {
        /* fall through */
      }
    }
    const plain = /filename="?([^";]+)"?/i.exec(header);
    return plain ? plain[1] : null;
  }
}
