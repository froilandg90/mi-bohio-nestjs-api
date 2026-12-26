import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogRoofOptionRepositoryPort } from '../ports/out/catalog-roof-option-repository.port.js';
import { CatalogRoofOption } from '../../domain/entities/catalog-roof-option.entity.js';
import { ListCatalogRoofOptionsUseCase } from './list-catalog-roof-options.use-case.js';

describe('ListCatalogRoofOptionsUseCase', () => {
  const findEnabledOptions =
    vi.fn<CatalogRoofOptionRepositoryPort['findEnabledOptions']>();
  const repository: CatalogRoofOptionRepositoryPort = { findEnabledOptions };
  const useCase = new ListCatalogRoofOptionsUseCase(repository);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('groups enabled options by material and condition category', async () => {
    findEnabledOptions.mockResolvedValue([
      CatalogRoofOption.reconstitute({
        category: 'MATERIAL',
        code: 'CONCRETO',
        label: 'Concreto',
        enabled: true,
      }),
      CatalogRoofOption.reconstitute({
        category: 'CONDITION',
        code: 'BUENO',
        label: 'Bueno',
        enabled: true,
      }),
      CatalogRoofOption.reconstitute({
        category: 'MATERIAL',
        code: 'TEJA',
        label: 'Teja',
        enabled: true,
      }),
      CatalogRoofOption.reconstitute({
        category: 'OTHER',
        code: 'IGNORED',
        label: 'No se muestra',
        enabled: true,
      }),
    ]);

    await expect(useCase.execute()).resolves.toEqual({
      data: {
        materials: [
          {
            category: 'MATERIAL',
            code: 'CONCRETO',
            label: 'Concreto',
            enabled: true,
          },
          {
            category: 'MATERIAL',
            code: 'TEJA',
            label: 'Teja',
            enabled: true,
          },
        ],
        conditions: [
          {
            category: 'CONDITION',
            code: 'BUENO',
            label: 'Bueno',
            enabled: true,
          },
        ],
      },
    });
    expect(findEnabledOptions).toHaveBeenCalledOnce();
  });

  it('returns empty groups when the catalog has no enabled options', async () => {
    findEnabledOptions.mockResolvedValue([]);

    await expect(useCase.execute()).resolves.toEqual({
      data: { materials: [], conditions: [] },
    });
  });
});
