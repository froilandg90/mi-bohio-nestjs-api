import type { DwellingListing } from '../../../domain/entities/dwelling-listing.entity.js';

export const DWELLING_DETAIL_REPOSITORY_PORT = Symbol(
  'DWELLING_DETAIL_REPOSITORY_PORT',
);

export interface DwellingDetailRepositoryPort {
  findById(id: string): Promise<DwellingListing | null>;
  recordViewOnce(dwellingId: string, userId: string): Promise<number>;
}
