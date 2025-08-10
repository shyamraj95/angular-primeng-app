import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private readonly _loading = signal(false);
  private loadingCount = 0;

  readonly loading = this._loading.asReadonly();

  show(): void {
    this.loadingCount++;
    this._loading.set(true);
  }

  hide(): void {
    this.loadingCount = Math.max(0, this.loadingCount - 1);
    if (this.loadingCount === 0) {
      this._loading.set(false);
    }
  }

  reset(): void {
    this.loadingCount = 0;
    this._loading.set(false);
  }
}