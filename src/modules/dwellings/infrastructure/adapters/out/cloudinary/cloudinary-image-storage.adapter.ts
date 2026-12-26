import { Buffer } from 'node:buffer';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { DwellingImageStoragePort } from '../../../../application/ports/out/dwelling-account-deletion.port.js';
import { DwellingImageDeletionFailedError } from '../../../../domain/errors/dwelling.errors.js';

@Injectable()
export class CloudinaryImageStorageAdapter implements DwellingImageStoragePort {
  constructor(private readonly config: ConfigService) {}

  async deleteImage(publicId: string): Promise<void> {
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');
    if (!cloudName || !apiKey || !apiSecret) {
      throw new DwellingImageDeletionFailedError();
    }

    const baseUrl =
      this.config.get<string>('CLOUDINARY_API_BASE_URL') ??
      'https://api.cloudinary.com';
    const endpoint =
      `${baseUrl.replace(/\/+$/, '')}/v1_1/${encodeURIComponent(cloudName)}` +
      '/image/destroy';
    const formData = new FormData();
    formData.append('public_id', publicId);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
        },
        body: formData,
      });
      if (!response.ok) {
        throw new DwellingImageDeletionFailedError();
      }

      const payload = (await response.json()) as { result?: unknown };
      if (payload.result !== 'ok' && payload.result !== 'not found') {
        throw new DwellingImageDeletionFailedError();
      }
    } catch (error) {
      if (error instanceof DwellingImageDeletionFailedError) {
        throw error;
      }
      throw new DwellingImageDeletionFailedError();
    }
  }
}
