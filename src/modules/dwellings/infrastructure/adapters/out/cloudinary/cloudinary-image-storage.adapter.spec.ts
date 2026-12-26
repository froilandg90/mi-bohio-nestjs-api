import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Buffer } from 'node:buffer';
import type { ConfigService } from '@nestjs/config';
import {
  DwellingImageDeletionFailedError,
  DwellingImageUploadFailedError,
} from '../../../../domain/errors/dwelling.errors.js';
import { CloudinaryImageStorageAdapter } from './cloudinary-image-storage.adapter.js';

describe('CloudinaryImageStorageAdapter', () => {
  const configValues: Record<string, string> = {
    CLOUDINARY_CLOUD_NAME: 'test-cloud',
    CLOUDINARY_API_KEY: 'test-key',
    CLOUDINARY_API_SECRET: 'test-secret',
    CLOUDINARY_API_BASE_URL: 'https://cloudinary.example/',
  };
  const getConfig = vi.fn((key: string) => configValues[key]);
  const config = { get: getConfig } as unknown as ConfigService;
  const fetchMock = vi.fn<typeof fetch>();
  let adapter: CloudinaryImageStorageAdapter;

  beforeEach(() => {
    vi.resetAllMocks();
    getConfig.mockImplementation((key: string) => configValues[key]);
    Object.assign(configValues, {
      CLOUDINARY_CLOUD_NAME: 'test-cloud',
      CLOUDINARY_API_KEY: 'test-key',
      CLOUDINARY_API_SECRET: 'test-secret',
      CLOUDINARY_API_BASE_URL: 'https://cloudinary.example/',
    });
    vi.stubGlobal('fetch', fetchMock);
    adapter = new CloudinaryImageStorageAdapter(config);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses authenticated Cloudinary destroy and accepts a successful result', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ result: 'ok' }), { status: 200 }),
    );

    await adapter.deleteImage('vivienda360/foto-1');

    const [url, options] = fetchMock.mock.calls[0] ?? [];
    if (!options) {
      throw new Error('Cloudinary request options were not captured');
    }

    expect(url).toBe(
      'https://cloudinary.example/v1_1/test-cloud/image/destroy',
    );
    expect(options.method).toBe('POST');
    expect(new Headers(options.headers).get('Authorization')).toBe(
      `Basic ${Buffer.from('test-key:test-secret').toString('base64')}`,
    );
    expect((options.body as FormData).get('public_id')).toBe(
      'vivienda360/foto-1',
    );
  });

  it('treats a missing Cloudinary image as already deleted', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ result: 'not found' }), { status: 200 }),
    );

    await expect(
      adapter.deleteImage('vivienda360/already-gone'),
    ).resolves.toBeUndefined();
  });

  it('fails safely for missing credentials or an unsuccessful destroy', async () => {
    configValues.CLOUDINARY_API_SECRET = '';
    await expect(adapter.deleteImage('vivienda360/foto-1')).rejects.toThrow(
      DwellingImageDeletionFailedError,
    );
    expect(fetchMock).not.toHaveBeenCalled();

    configValues.CLOUDINARY_API_SECRET = 'test-secret';
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ result: 'error' }), { status: 200 }),
    );
    await expect(adapter.deleteImage('vivienda360/foto-1')).rejects.toThrow(
      DwellingImageDeletionFailedError,
    );
  });

  it('uploads bytes with server credentials and returns the storage identifiers', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          secure_url: 'https://res.cloudinary.example/home.jpg',
          public_id: 'vivienda360/home',
        }),
        { status: 200 },
      ),
    );
    await expect(
      adapter.uploadImage({
        bytes: new Uint8Array([0xff, 0xd8, 0xff]),
        contentType: 'image/jpeg',
        filename: 'home.jpg',
      }),
    ).resolves.toEqual({
      url: 'https://res.cloudinary.example/home.jpg',
      publicId: 'vivienda360/home',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    if (!options) {
      throw new Error('Cloudinary request options were not captured');
    }
    expect(url).toBe(
      'https://cloudinary.example/v1_1/test-cloud/image/upload',
    );
    expect(options.method).toBe('POST');
    expect(new Headers(options.headers).get('authorization')).toBe(
      `Basic ${Buffer.from('test-key:test-secret').toString('base64')}`,
    );
    const formData = options.body as FormData;
    expect(formData.get('folder')).toBe('vivienda360');
    expect(formData.get('file')).toMatchObject({
      name: 'home.jpg',
      type: 'image/jpeg',
    });
  });

  it('maps remote upload failures to a semantic domain error', async () => {
    fetchMock.mockResolvedValue(new Response('failed', { status: 500 }));

    await expect(
      adapter.uploadImage({
        bytes: new Uint8Array([0xff, 0xd8, 0xff]),
        contentType: 'image/jpeg',
        filename: 'home.jpg',
      }),
    ).rejects.toBeInstanceOf(DwellingImageUploadFailedError);
  });
});
