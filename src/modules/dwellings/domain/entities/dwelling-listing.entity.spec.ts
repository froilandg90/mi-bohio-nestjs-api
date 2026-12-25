import { describe, expect, it } from 'vitest';
import { DwellingListing } from './dwelling-listing.entity.js';

describe('DwellingListing', () => {
  it('normalizes contacts and presents stored external image ids as public_id', () => {
    const dwelling = DwellingListing.reconstitute({
      id: '66f000000000000000000001',
      location: {},
      contact: { name: ' Contacto ', phone: ' +53 555 ' },
      contacts: [],
      details: [
        {
          place: 'Sala',
          external_id: 'mibohio/image-1',
          url: 'https://images.example/image-1.jpg',
        },
      ],
      features: {},
      listingType: 'venta',
      user: {},
      likesCount: 0,
      popular: false,
      publicationStatus: 'ACTIVE',
      source: 'M’Bohio',
      link: '',
      viewsCount: 0,
    });

    const result = dwelling.toPrimitives();

    expect(result.contact).toEqual({
      name: 'Contacto',
      phone: '+53 555',
      phones: ['+53 555'],
    });
    expect(result.contacts).toEqual([result.contact]);
    expect(result.currency).toBe('CUP');
    expect(result.details).toEqual([
      {
        place: 'Sala',
        url: 'https://images.example/image-1.jpg',
        public_id: 'mibohio/image-1',
      },
    ]);
  });

  it('does not default a currency for barter listings', () => {
    const dwelling = DwellingListing.reconstitute({
      id: '66f000000000000000000001',
      location: {},
      contact: { name: 'Contacto' },
      contacts: [{ name: 'Contacto' }],
      details: [],
      features: {},
      listingType: 'permuta',
      user: {},
      likesCount: 0,
      popular: false,
      publicationStatus: 'ACTIVE',
      source: 'Facebook',
      link: 'https://facebook.com/listing/1',
      viewsCount: 0,
    });

    expect(dwelling.toPrimitives().currency).toBeUndefined();
  });
});
