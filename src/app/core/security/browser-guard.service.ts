import { Injectable } from '@angular/core';

interface RateEntry {
  count: number;
  resetAt: number;
}

@Injectable({ providedIn: 'root' })
export class BrowserGuardService {
  private readonly PREFIX = 'barigain_rate_';

  canSubmit(action: string, maxAttempts: number, windowMs: number): boolean {
    const key = this.PREFIX + action;
    const now = Date.now();
    const current = this.read(key);

    if (!current || current.resetAt <= now) {
      this.write(key, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (current.count >= maxAttempts) return false;

    current.count += 1;
    this.write(key, current);
    return true;
  }

  reset(action: string): void {
    localStorage.removeItem(this.PREFIX + action);
  }

  private read(key: string): RateEntry | null {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') as RateEntry | null;
    } catch {
      return null;
    }
  }

  private write(key: string, entry: RateEntry): void {
    localStorage.setItem(key, JSON.stringify(entry));
  }
}
