import { describe, expect, it } from 'vitest';
import { CatalogLocation } from './catalog-location.entity.js';

describe('CatalogLocation', () => {
  it('filters towns ignoring case and external whitespace', () => {
    const location = CatalogLocation.reconstitute({
      province: 'La Habana',
      towns: [
        { name: 'Playa', divisions: ['Miramar'] },
        { name: 'Centro Habana', divisions: ['Pueblo Nuevo'] },
      ],
    });

    expect(location.filterByTownName('  pLaYa ')?.toPrimitives()).toEqual({
      province: 'La Habana',
      towns: [{ name: 'Playa', divisions: ['Miramar'] }],
    });
  });

  it('returns null when the town does not belong to this province', () => {
    const location = CatalogLocation.reconstitute({
      province: 'La Habana',
      towns: [{ name: 'Playa' }],
    });

    expect(location.filterByTownName('Varadero')).toBeNull();
  });

  it('defaults missing towns and divisions to empty arrays', () => {
    const location = CatalogLocation.reconstitute({
      province: 'La Habana',
      towns: [{ name: 'Playa' }],
    });

    expect(location.toPrimitives()).toEqual({
      province: 'La Habana',
      towns: [{ name: 'Playa', divisions: [] }],
    });
  });
});
