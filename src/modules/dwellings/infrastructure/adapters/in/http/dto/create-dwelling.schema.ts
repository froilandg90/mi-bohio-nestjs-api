import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  phones: z.array(z.string()).optional(),
});

const detailSchema = z.object({
  place: z.string(),
  amount: z.number().finite(),
  url: z.string().optional(),
  external_id: z.string().optional(),
  public_id: z.string().optional(),
  _id: z.string().optional(),
});

const roofSchema = z.object({
  composition: z.enum(['COMPLETE', 'MIXED']),
  sections: z.array(
    z.object({
      materialCode: z.string(),
      conditionCode: z.string(),
      places: z.array(z.string()).default([]),
    }),
  ).min(1),
});

const locationSchema = z.object({
  address: z.string(),
  division: z.string(),
  town: z.string(),
  province: z.string(),
});

const featuresSchema = z.object({
  category: z.enum(['casa', 'apartamento', 'residencia']).default('casa'),
  floor: z.number().finite(),
  cesspool: z.boolean().default(false),
  meter: z.enum(['110v', '110-220v']).optional(),
  telephone: z.boolean().default(false),
  internet: z.boolean().default(false),
});

export const createDwellingSchema = z.object({
  location: locationSchema,
  remark: z.string().optional(),
  price: z.number().finite().nullable().optional(),
  currency: z.string().nullable().optional(),
  contact: contactSchema.optional(),
  contacts: z.array(contactSchema).optional(),
  details: z.array(detailSchema),
  features: featuresSchema,
  roof: roofSchema,
  listingType: z.enum(['venta', 'permuta', 'ambas']),
  exchangeRequirements: z.string().optional(),
  source: z.enum([
    'Facebook',
    'Telegram',
    'WhatsApp',
    'Instagram',
    'Revolico',
    'M’Bohio',
  ]).optional(),
  link: z.string().optional(),
});

export type CreateDwellingDto = z.infer<typeof createDwellingSchema>;

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 5;

export interface ValidatedDwellingImage {
  bytes: Uint8Array;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  filename: string;
}

interface IncomingMultipartFile {
  buffer?: Uint8Array;
  originalname?: string;
  size?: number;
}

export function parseDwellingMultipartFields(
  body: Record<string, unknown>,
): unknown {
  const values: Record<string, unknown> = {};
  for (const [key, rawValue] of Object.entries(body)) {
    const parts = key.replace(/\]/g, '').split('[');
    const value = normalizeMultipartValue(rawValue, parts.at(-1) ?? key);
    setDeep(values, parts, value);
  }

  const details = values.details;
  if (Array.isArray(details)) {
    for (const value of details) {
      if (
        isRecord(value) &&
        typeof value.public_id === 'string' &&
        typeof value.external_id !== 'string'
      ) {
        value.external_id = value.public_id;
      }
    }
  }
  return values;
}

export function parseDwellingImageFiles(
  values: unknown,
): ValidatedDwellingImage[] {
  if (!Array.isArray(values)) {
    return [];
  }
  if (values.length > MAX_FILES) {
    throw new Error('Solo se permiten 5 fotos por anuncio');
  }
  return values.map((value) => {
    const file = value as IncomingMultipartFile;
    const bytes = file.buffer;
    if (!bytes || bytes.byteLength === 0 || bytes.byteLength > MAX_FILE_BYTES) {
      throw new Error('Cada imagen debe pesar como máximo 5 MB');
    }

    const contentType = imageContentType(bytes);
    if (!contentType) {
      throw new Error('Solo se permiten imágenes JPG, PNG o WEBP');
    }
    return {
      bytes,
      contentType,
      filename: file.originalname ?? 'dwelling-image',
    };
  });
}

function normalizeMultipartValue(value: unknown, key: string): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeMultipartValue(item, key));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, childValue]) => [
        childKey,
        normalizeMultipartValue(childValue, childKey),
      ]),
    );
  }
  if (typeof value !== 'string') {
    return value;
  }
  if (value === 'null') {
    return null;
  }
  if (value === '' && ['url', 'public_id', 'external_id', 'currency', 'price'].includes(key)) {
    return undefined;
  }
  if (['price', 'amount', 'floor'].includes(key)) {
    const number = Number(value);
    return Number.isFinite(number) ? number : value;
  }
  if (
    ['cesspool', 'telephone', 'internet'].includes(key) &&
    (value === 'true' || value === 'false')
  ) {
    return value === 'true';
  }
  return value;
}

function setDeep(
  target: Record<string, unknown> | unknown[],
  parts: string[],
  value: unknown,
): void {
  let cursor: Record<string, unknown> | unknown[] = target;
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index]!;
    const key: string | number = Array.isArray(cursor) ? Number(part) : part;
    if (index === parts.length - 1) {
      (cursor as Record<string | number, unknown>)[key] = value;
      return;
    }
    const nextIsIndex = /^\d+$/.test(parts[index + 1]!);
    let child = (cursor as Record<string | number, unknown>)[key];
    if (!isRecord(child) && !Array.isArray(child)) {
      child = nextIsIndex ? [] : {};
      (cursor as Record<string | number, unknown>)[key] = child;
    }
    cursor = child as Record<string, unknown> | unknown[];
  }
}

function imageContentType(
  bytes: Uint8Array,
): ValidatedDwellingImage['contentType'] | undefined {
  if (
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === 'RIFF' &&
    readAscii(bytes, 8, 4) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return undefined;
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  return String.fromCharCode(...bytes.slice(offset, offset + length));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
