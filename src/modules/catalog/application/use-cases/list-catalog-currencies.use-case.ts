import { Inject, Injectable } from '@nestjs/common';
import { CATALOG_CURRENCY_REPOSITORY_PORT } from '../ports/out/catalog-currency-repository.port.js';
import type { CatalogCurrencyRepositoryPort } from '../ports/out/catalog-currency-repository.port.js';
import type { CatalogCurrencySnapshot } from '../../domain/entities/catalog-currency.entity.js';

export interface ListCatalogCurrenciesOutput {
  data: CatalogCurrencySnapshot[];
}

@Injectable()
export class ListCatalogCurrenciesUseCase {
  constructor(
    @Inject(CATALOG_CURRENCY_REPOSITORY_PORT)
    private readonly repository: CatalogCurrencyRepositoryPort,
  ) {}

  async execute(): Promise<ListCatalogCurrenciesOutput> {
    const currencies = await this.repository.findAll();
    return {
      data: currencies.map((currency) => currency.toPrimitives()),
    };
  }
}
