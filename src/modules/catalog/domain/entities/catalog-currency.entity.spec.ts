import { describe, expect, it } from 'vitest';
import { CatalogCurrency } from './catalog-currency.entity.js';

describe('CatalogCurrency', () => {
  it('rehydrates and exposes only the public catalog fields', () => {
    const currency = CatalogCurrency.reconstitute({
      code: 'CUP',
      name: 'Peso cubano',
      enabled: false,
    });

    expect(currency.toPrimitives()).toEqual({
      code: 'CUP',
      name: 'Peso cubano',
      enabled: false,
    });
  });
});
