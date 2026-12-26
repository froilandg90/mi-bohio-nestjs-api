import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogCurrencyRepositoryPort } from '../ports/out/catalog-currency-repository.port.js';
import { CatalogCurrency } from '../../domain/entities/catalog-currency.entity.js';
import { ListCatalogCurrenciesUseCase } from './list-catalog-currencies.use-case.js';

describe('ListCatalogCurrenciesUseCase', () => {
  const findAll = vi.fn<CatalogCurrencyRepositoryPort['findAll']>();
  const repository: CatalogCurrencyRepositoryPort = { findAll };
  const useCase = new ListCatalogCurrenciesUseCase(repository);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('projects currencies without filtering disabled entries', async () => {
    findAll.mockResolvedValue([
      CatalogCurrency.reconstitute({
        code: 'CUP',
        name: 'Peso cubano',
        enabled: true,
      }),
      CatalogCurrency.reconstitute({
        code: 'USD',
        name: 'Dólar',
        enabled: false,
      }),
    ]);

    await expect(useCase.execute()).resolves.toEqual({
      data: [
        { code: 'CUP', name: 'Peso cubano', enabled: true },
        { code: 'USD', name: 'Dólar', enabled: false },
      ],
    });
    expect(findAll).toHaveBeenCalledOnce();
  });
});
