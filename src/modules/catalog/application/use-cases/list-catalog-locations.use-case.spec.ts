import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogLocationRepositoryPort } from '../ports/out/catalog-location-repository.port.js';
import { CatalogLocation } from '../../domain/entities/catalog-location.entity.js';
import { ListCatalogLocationsUseCase } from './list-catalog-locations.use-case.js';

describe('ListCatalogLocationsUseCase', () => {
  const findByProvince =
    vi.fn<CatalogLocationRepositoryPort['findByProvince']>();
  const repository: CatalogLocationRepositoryPort = { findByProvince };
  const useCase = new ListCatalogLocationsUseCase(repository);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns locations and normalizes missing divisions', async () => {
    findByProvince.mockResolvedValue([
      CatalogLocation.reconstitute({
        province: 'La Habana',
        towns: [{ name: 'Playa' }],
      }),
    ]);

    await expect(useCase.execute({})).resolves.toEqual({
      data: [
        {
          province: 'La Habana',
          towns: [{ name: 'Playa', divisions: [] }],
        },
      ],
    });
    expect(findByProvince).toHaveBeenCalledWith(undefined);
  });

  it('filters matching towns and excludes provinces without a match', async () => {
    findByProvince.mockResolvedValue([
      CatalogLocation.reconstitute({
        province: 'La Habana',
        towns: [
          { name: 'Playa', divisions: ['Miramar', 'Siboney'] },
          { name: 'Centro Habana', divisions: ['Pueblo Nuevo'] },
        ],
      }),
      CatalogLocation.reconstitute({
        province: 'Matanzas',
        towns: [{ name: 'Varadero', divisions: ['Centro'] }],
      }),
    ]);

    await expect(
      useCase.execute({ province: 'LA HABANA', town: '  pLaYa ' }),
    ).resolves.toEqual({
      data: [
        {
          province: 'La Habana',
          towns: [{ name: 'Playa', divisions: ['Miramar', 'Siboney'] }],
        },
      ],
    });
    expect(findByProvince).toHaveBeenCalledWith('LA HABANA');
  });

  it('returns an empty list when no town matches', async () => {
    findByProvince.mockResolvedValue([
      CatalogLocation.reconstitute({
        province: 'La Habana',
        towns: [{ name: 'Playa' }],
      }),
    ]);

    await expect(
      useCase.execute({ town: 'Varadero' }),
    ).resolves.toEqual({ data: [] });
  });

  it('treats an empty town query as no town filter', async () => {
    findByProvince.mockResolvedValue([
      CatalogLocation.reconstitute({
        province: 'La Habana',
        towns: [{ name: 'Playa' }],
      }),
    ]);

    await expect(useCase.execute({ town: '' })).resolves.toEqual({
      data: [
        {
          province: 'La Habana',
          towns: [{ name: 'Playa', divisions: [] }],
        },
      ],
    });
  });
});
