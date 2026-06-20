import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ClientIdentityService {
  private readonly KEY = 'barigain_client_id';

  get id(): string {
    let value = localStorage.getItem(this.KEY);
    if (!value) {
      value = this.createId();
      localStorage.setItem(this.KEY, value);
    }
    return value;
  }

  private createId(): string {
    const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return `web-${random}`;
  }
}
