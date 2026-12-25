import { describe, expect, it } from 'vitest';
import { DwellingListingPersistenceMapper } from './dwelling-listing-persistence.mapper.js';

describe('DwellingListingPersistenceMapper', () => {
  it('rehydrates legacy defaults and normalizes its public response fields', () => {
    const listing = DwellingListingPersistenceMapper.toDomain({
      _id: '66f000000000000000000001',
      contact: { name: ' Dueño ', phone: '+5350000000' },
      details: [
        {
          place: 'Sala',
          external_id: 'mibohio/image-1',
          url: 'https://images.example/image-1.jpg',
        },
      ],
      listingType: 'venta',
      roof: {
        composition: 'COMPLETE',
        sections: [{
          materialCode: ' concreto ',
          conditionCode: ' bueno ',
          places: [],
        }],
      },
    });

    expect(listing.toPrimitives()).toMatchObject({
      id: '66f000000000000000000001',
      contact: {
        name: 'Dueño',
        phone: '+5350000000',
        phones: ['+5350000000'],
      },
      contacts: [{
        name: 'Dueño',
        phone: '+5350000000',
        phones: ['+5350000000'],
      }],
      details: [{
        place: 'Sala',
        public_id: 'mibohio/image-1',
      }],
      currency: 'CUP',
      publicationStatus: 'ACTIVE',
      likesCount: 0,
      popular: false,
      source: 'M’Bohio',
      link: '',
      viewsCount: 0,
      roof: {
        composition: 'COMPLETE',
        sections: [{
          materialCode: 'CONCRETO',
          conditionCode: 'BUENO',
          places: [],
        }],
      },
    });
    expect(listing.toPrimitives().details[0]).not.toHaveProperty('external_id');
  });

  it('omits malformed historical roof data instead of failing the whole listing', () => {
    const listing = DwellingListingPersistenceMapper.toDomain({
      _id: '66f000000000000000000001',
      contact: { name: 'Dueño', phone: '+5350000000' },
      listingType: 'venta',
      roof: {
        composition: 'COMPLETE',
        sections: [],
      },
    });

    expect(listing.toPrimitives().roof).toBeUndefined();
  });
});
