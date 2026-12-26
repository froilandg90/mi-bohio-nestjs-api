import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DwellingListingRepositoryPort,
} from '../ports/out/dwelling-listing-repository.port.js';
import { ListPublicDwellingsUseCase } from './list-public-dwellings.use-case.js';

describe('ListPublicDwellingsUseCase', () => {
  const listPublic = vi.fn<DwellingListingRepositoryPort['listPublic']>();
  const repository: DwellingListingRepositoryPort = {
    listPublic,
    listOwnedByEmail: vi.fn(),
  };
  let useCase: ListPublicDwellingsUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new ListPublicDwellingsUseCase(repository);
  });

  it('delegates public listing and pagination criteria to its repository', async () => {
    const query = {
      page: 1,
      limit: 3,
      popular: 'true',
    } as const;
    const result = {
      data: [],
      total: 0,
      totalPages: 0,
      currentPage: 1,
    };
    listPublic.mockResolvedValue(result);

    await expect(useCase.execute(query)).resolves.toBe(result);
    expect(listPublic).toHaveBeenCalledWith(query);
  });
});
