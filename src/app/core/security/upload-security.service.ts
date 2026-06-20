import { Injectable } from '@angular/core';

export interface UploadValidationRule {
  maxBytes: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
}

@Injectable({ providedIn: 'root' })
export class UploadSecurityService {
  readonly productImageRule: UploadValidationRule = {
    maxBytes: 3 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExtensions: ['jpg', 'jpeg', 'png', 'webp']
  };

  readonly careerPdfRule: UploadValidationRule = {
    maxBytes: 2 * 1024 * 1024,
    allowedMimeTypes: ['application/pdf'],
    allowedExtensions: ['pdf']
  };

  validate(file: File, rule: UploadValidationRule): void {
    const extension = this.extensionOf(file.name);
    const mime = (file.type || '').toLowerCase();

    if (!rule.allowedExtensions.includes(extension)) {
      throw new Error(`Invalid file extension. Allowed: ${rule.allowedExtensions.join(', ')}`);
    }

    if (mime && !rule.allowedMimeTypes.includes(mime)) {
      throw new Error(`Invalid file type. Allowed: ${rule.allowedMimeTypes.join(', ')}`);
    }

    if (file.size > rule.maxBytes) {
      const maxMb = Math.round(rule.maxBytes / 1024 / 1024);
      throw new Error(`File is too large. Maximum allowed size is ${maxMb}MB.`);
    }
  }

  safeFileName(fileName: string): string {
    const clean = fileName
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-.]+|[-.]+$/g, '');

    return clean || `file-${Date.now()}`;
  }

  extensionOf(fileName: string): string {
    const parts = String(fileName || '').toLowerCase().split('.');
    return parts.length > 1 ? parts.pop() || '' : '';
  }
}
