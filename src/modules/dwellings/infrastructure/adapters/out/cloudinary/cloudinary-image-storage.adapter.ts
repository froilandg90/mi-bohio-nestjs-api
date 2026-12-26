import { Buffer } from 'node:buffer';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  DwellingImageUpload,
  DwellingImageUploadPort,
  DwellingUploadedImage,
} from '../../../../application/ports/out/dwelling-creation.port.js';
import type { DwellingImageStoragePort } from '../../../../application/ports/out/dwelling-account-deletion.port.js';
import {
  DwellingImageDeletionFailedError,
  DwellingImageUploadFailedError,
} from '../../../../domain/errors/dwelling.errors.js';

@Injectable()
export class CloudinaryImageStorageAdapter
  implements DwellingImageStoragePort, DwellingImageUploadPort
{
  constructor(private readonly config: ConfigService) {}

  async uploadImage(image: DwellingImageUpload): Promise<DwellingUploadedImage> {
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');
    if (!cloudName || !apiKey || !apiSecret) {
      throw new DwellingImageUploadFailedError();
    }

    const baseUrl =
      this.config.get<string>('CLOUDINARY_API_BASE_URL') ??
      'https://api.cloudinary.com';
    const endpoint =
      `${baseUrl.replace(/\/+$/, '')}/v1_1/${encodeURIComponent(cloudName)}` +
      '/image/upload';
    const formData = new FormData();
    formData.append(
      'file',
      new Blob([Buffer.from(image.bytes)], { type: image.contentType }),
      image.filename,
    );
    formData.append('folder', 'vivienda360');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
        },
        body: formData,
      });
      if (!response.ok) {
        throw new DwellingImageUploadFailedError();
      }

      const result = (await response.json()) as {
        secure_url?: unknown;
        public_id?: unknown;
      };
      if (
        typeof result.secure_url !== 'string' ||
        typeof result.public_id !== 'string'
      ) {
        throw new DwellingImageUploadFailedError();
      }
      return { url: result.secure_url, publicId: result.public_id };
    } catch (error) {
      if (error instanceof DwellingImageUploadFailedError) {
        throw error;
      }
      throw new DwellingImageUploadFailedError();
    }
  }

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
