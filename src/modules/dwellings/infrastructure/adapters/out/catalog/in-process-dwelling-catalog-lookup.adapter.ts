import { Injectable } from '@nestjs/common';
import { ListCatalogCurrenciesUseCase } from '../../../../../catalog/application/use-cases/list-catalog-currencies.use-case.js';
import { ListCatalogRoofOptionsUseCase } from '../../../../../catalog/application/use-cases/list-catalog-roof-options.use-case.js';
import type { DwellingCatalogLookupPort } from '../../../../application/ports/out/dwelling-creation.port.js';

@Injectable()
export class InProcessDwellingCatalogLookupAdapter
  implements DwellingCatalogLookupPort
{
  constructor(
    private readonly listCurrencies: ListCatalogCurrenciesUseCase,
    private readonly listRoofOptions: ListCatalogRoofOptionsUseCase,
  ) {}

  async isCurrencyEnabled(code: string): Promise<boolean> {
    const currencies = await this.listCurrencies.execute();
    return currencies.data.some(
      (currency) =>
        currency.enabled && currency.code.toUpperCase() === code.toUpperCase(),
    );
  }

  async areRoofOptionsEnabled(
    materialCodes: string[],
    conditionCodes: string[],
  ): Promise<boolean> {
    const options = await this.listRoofOptions.execute();
    const materials = new Set(options.data.materials.map((option) => option.code));
    const conditions = new Set(options.data.conditions.map((option) => option.code));
    return (
      materialCodes.every((code) => materials.has(code)) &&
      conditionCodes.every((code) => conditions.has(code))
    );
  }
}
