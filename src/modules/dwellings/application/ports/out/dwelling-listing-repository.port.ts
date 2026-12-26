import type {
  DwellingListing,
} from '../../../domain/entities/dwelling-listing.entity.js';

export interface DwellingListQuery {
  page: number;
  limit: number;
  popular?: 'true' | 'false';
  recent?: 'true' | 'false';
  search?: string;
  listingType?: 'venta' | 'permuta' | 'ambas';
  price?: number;
  currency?: string;
  provinces?: string;
  floor?: number;
  amountBedRoom?: number;
  garage?: 'true' | 'false';
  telephone?: 'true' | 'false';
  internet?: 'true' | 'false';
  cesspool?: 'true' | 'false';
  yard?: 'true' | 'false';
  voltage?: 'true' | 'false';
  porch?: 'true' | 'false';
  categories?: string;
}

export interface DwellingListPage {
  data: DwellingListing[];
  total: number;
  totalPages: number;
  currentPage: number;
}

export const DWELLING_LISTING_REPOSITORY_PORT = Symbol(
  'DWELLING_LISTING_REPOSITORY_PORT',
);

export interface DwellingListingRepositoryPort {
  listPublic(query: DwellingListQuery): Promise<DwellingListPage>;
  listOwnedByEmail(
    ownerEmail: string,
    query: DwellingListQuery,
  ): Promise<DwellingListPage>;
}
