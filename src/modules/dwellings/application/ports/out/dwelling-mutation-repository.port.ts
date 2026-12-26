import type { DwellingListing } from '../../../domain/entities/dwelling-listing.entity.js';

export const DWELLING_MUTATION_REPOSITORY_PORT = Symbol(
  'DWELLING_MUTATION_REPOSITORY_PORT',
);

export interface DwellingMutationRepositoryPort {
  findById(id: string): Promise<DwellingListing | null>;
  updateOwned(
    id: string,
    userId: string,
    changes: Record<string, unknown>,
  ): Promise<DwellingListing | null>;
  deleteOwned(id: string, userId: string): Promise<boolean>;
}
