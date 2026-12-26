import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DwellingListPage,
  DwellingListQuery,
  DwellingListingRepositoryPort,
} from '../ports/out/dwelling-listing-repository.port.js';
import { ListMyDwellingsUseCase } from './list-my-dwellings.use-case.js';

describe('ListMyDwellingsUseCase', () => {
  const listOwnedByEmail =
    vi.fn<DwellingListingRepositoryPort['listOwnedByEmail']>();
  const repository: DwellingListingRepositoryPort = {
    listPublic: vi.fn(),
    listOwnedByEmail,
  };
  let useCase: ListMyDwellingsUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new ListMyDwellingsUseCase(repository);
  });

  it('scopes the listing to the authenticated email and delegates pagination', async () => {
    const query: DwellingListQuery = { page: 2, limit: 10 };
    const result: DwellingListPage = {
      data: [],
      total: 14,
      totalPages: 2,
      currentPage: 2,
    };
    listOwnedByEmail.mockResolvedValue(result);

    await expect(
      useCase.execute('owner@example.com', query),
    ).resolves.toBe(result);
    expect(listOwnedByEmail).toHaveBeenCalledWith(
      'owner@example.com',
      query,
    );
  });
});
