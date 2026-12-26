import { describe, expect, it } from 'vitest';
import {
  parseDwellingImageFiles,
  parseDwellingMultipartFields,
} from './create-dwelling.schema.js';

describe('create dwelling HTTP payload parsing', () => {
  it('reconstructs Flutter bracket fields and converts scalar types', () => {
    const payload = parseDwellingMultipartFields({
      'details[0][place]': 'Sala',
      'details[0][amount]': '2',
      'features[floor]': '1',
      'features[cesspool]': 'false',
      'roof[sections][0][materialCode]': 'TILE',
    }) as Record<string, unknown>;

    expect(payload).toMatchObject({
      details: [{ place: 'Sala', amount: 2 }],
      features: { floor: 1, cesspool: false },
      roof: { sections: [{ materialCode: 'TILE' }] },
    });
  });

  it('accepts supported image signatures and rejects unsupported bytes', () => {
    const [image] = parseDwellingImageFiles([
      {
        buffer: new Uint8Array([0xff, 0xd8, 0xff, 0x00]),
        originalname: 'home.jpg',
      },
    ]);
    expect(image).toMatchObject({
      contentType: 'image/jpeg',
      filename: 'home.jpg',
    });

    expect(() =>
      parseDwellingImageFiles([
        { buffer: new Uint8Array([0x00, 0x01, 0x02]), originalname: 'home.jpg' },
      ]),
    ).toThrow('Solo se permiten imágenes JPG, PNG o WEBP');
  });

  it('enforces image count and size limits at the HTTP boundary', () => {
    const image = {
      buffer: new Uint8Array([0xff, 0xd8, 0xff]),
      originalname: 'home.jpg',
    };
    expect(() =>
      parseDwellingImageFiles([image, image, image, image, image, image]),
    ).toThrow('Solo se permiten 5 fotos por anuncio');
    expect(() =>
      parseDwellingImageFiles([
        {
          buffer: new Uint8Array(5 * 1024 * 1024 + 1).fill(0xff),
          originalname: 'large.jpg',
        },
      ]),
    ).toThrow('Cada imagen debe pesar como máximo 5 MB');
  });
});
