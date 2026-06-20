import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CacheService {
  private cache = new Map<string, { value: any; timestamp: number }>();


  getCache<T>(key: string, maxAge = 15000): Observable<T> | null {
    if (this.cache.has(key)) {
      const cached = this.cache.get(key)!;
      if (Date.now() - cached.timestamp < maxAge) {
        return of(cached.value);
      } else {
        this.clearCache(key);
        return null;
      }
    }

    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Date.now() - parsed.timestamp < maxAge) {
        this.cache.set(key, parsed);
        return of(parsed.value);
      } else {
        this.clearCache(key);
        return null;
      }
    }

    return null;
  }

  setCache(key: string, value: any): void {
    const cacheObject = {
      value,
      timestamp: Date.now()
    };
    this.cache.set(key, cacheObject);
    localStorage.setItem(key, JSON.stringify(cacheObject));
  }

  clearCache(key: string): void {
    this.cache.delete(key);
    localStorage.removeItem(key);
  }

  

  clearAllCache(): void {
    this.cache.clear();
    localStorage.clear();
  }
}
