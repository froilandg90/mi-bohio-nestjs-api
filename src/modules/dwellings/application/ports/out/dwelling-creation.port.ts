import type { Dwelling } from '../../../domain/entities/dwelling.entity.js';
import type { DwellingListing } from '../../../domain/entities/dwelling-listing.entity.js';

export interface DwellingOwner {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

export const DWELLING_OWNER_LOOKUP_PORT = Symbol(
  'DWELLING_OWNER_LOOKUP_PORT',
);

export interface DwellingOwnerLookupPort {
  findOwner(userId: string): Promise<DwellingOwner | null>;
}

export const DWELLING_CATALOG_LOOKUP_PORT = Symbol(
  'DWELLING_CATALOG_LOOKUP_PORT',
);

export interface DwellingCatalogLookupPort {
  isCurrencyEnabled(code: string): Promise<boolean>;
  areRoofOptionsEnabled(
    materialCodes: string[],
    conditionCodes: string[],
  ): Promise<boolean>;
}

export const DWELLING_CREATE_REPOSITORY_PORT = Symbol(
  'DWELLING_CREATE_REPOSITORY_PORT',
);

export interface DwellingCreateRepositoryPort {
  create(dwelling: Dwelling): Promise<DwellingListing>;
}

export interface DwellingUploadedImage {
  url: string;
  publicId: string;
}

export interface DwellingImageUpload {
  bytes: Uint8Array;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  filename: string;
}

export const DWELLING_IMAGE_UPLOAD_PORT = Symbol(
  'DWELLING_IMAGE_UPLOAD_PORT',
);

export interface DwellingImageUploadPort {
  uploadImage(image: DwellingImageUpload): Promise<DwellingUploadedImage>;
}
