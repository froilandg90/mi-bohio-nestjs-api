import { describe, expect, it } from 'vitest';
import { Dwelling } from './dwelling.entity.js';
import { DwellingListing } from './dwelling-listing.entity.js';

const input = {
  location: { address: 'Calle 1', division: 'Centro', town: 'Playa', province: 'La Habana' },
  contact: { name: ' Dueño ', phone: '+5350000000' },
  details: [{ place: 'Fachada', amount: 1 }],
  features: { floor: 1 },
  roof: {
    composition: 'COMPLETE' as const,
    sections: [{ materialCode: 'hormigon', conditionCode: 'bueno', places: [] }],
  },
  listingType: 'venta' as const,
  user: { id: '66f000000000000000000001', name: 'Dueño', email: 'owner@example.com' },
  currency: 'cup',
  publicationStatus: 'ACTIVE' as const,
  publicationSource: 'FREE' as const,
  now: new Date('2026-12-26T00:00:00.000Z'),
};

describe('Dwelling creation aggregate', () => {
  it('normalizes contact phones, roof codes and currency while applying sale defaults', () => {
    const dwelling = Dwelling.create(input).toPrimitives();

    expect(dwelling.contact).toEqual({
      name: 'Dueño',
      phone: '+5350000000',
      phones: ['+5350000000'],
    });
    expect(dwelling.roof.sections[0]).toMatchObject({
      materialCode: 'HORMIGON',
      conditionCode: 'BUENO',
    });
    expect(dwelling.currency).toBe('CUP');
    expect(dwelling.exchangeRequirements).toBeUndefined();
    expect(dwelling.publicationStatus).toBe('ACTIVE');
  });

  it('requires a phone for every M’Bohio contact', () => {
    expect(() =>
      Dwelling.create({
        ...input,
        contacts: [{ name: 'Sin teléfono' }],
      }),
    ).toThrow('Cada contacto debe tener al menos un teléfono');
  });

  it('requires a valid external URL for third-party listings', () => {
    expect(() =>
      Dwelling.create({
        ...input,
        source: 'Facebook',
        link: 'javascript:alert(1)',
      }),
    ).toThrow('El enlace del anuncio externo no es válido');
  });

  it('associates uploaded images with the next image-free details in order', () => {
    const dwelling = Dwelling.create(input);
    dwelling.attachImages([
      { url: 'https://images.example/one.jpg', publicId: 'vivienda360/one' },
    ]);

    expect(dwelling.toPrimitives().details[0]).toMatchObject({
      url: 'https://images.example/one.jpg',
      external_id: 'vivienda360/one',
    });
  });

  it('rehydrates stored primitives without rerunning creation normalization', () => {
    const created = Dwelling.create(input).toPrimitives();
    const rehydrated = Dwelling.reconstitute({
      ...created,
      id: '66f000000000000000000001',
      createdAt: new Date('2026-12-26T01:00:00.000Z'),
    });

    expect(rehydrated.toPrimitives()).toMatchObject({
      id: '66f000000000000000000001',
      createdAt: new Date('2026-12-26T01:00:00.000Z'),
      location: input.location,
    });
  });

  it('applies partial edits without losing omitted fields and accepts null price markers', () => {
    const listing = DwellingListing.reconstitute({
      id: '66f000000000000000000001',
      location: input.location,
      contact: input.contact,
      contacts: [input.contact],
      details: [{ place: 'Fachada', amount: 1 }],
      features: { category: 'casa', floor: 1 },
      roof: {
        composition: 'COMPLETE',
        sections: [{ materialCode: 'HORMIGON', conditionCode: 'BUENO', places: [] }],
      },
      listingType: 'venta',
      user: input.user,
      price: 25000,
      currency: 'CUP',
      exchangeRequirements: 'Permuta por apartamento',
      likesCount: 2,
      popular: true,
      publicationStatus: 'ACTIVE',
      publicationSource: 'FREE',
      source: 'M’Bohio',
      link: '',
      viewsCount: 4,
    }).toPrimitives();

    expect(Dwelling.applyUpdate(listing, {
      price: null,
      currency: null,
      remark: 'Actualizado',
    })).toMatchObject({
      price: null,
      currency: null,
      remark: 'Actualizado',
    });
    expect(Dwelling.applyUpdate(listing, { remark: 'Actualizado' }))
      .not.toHaveProperty('price');
  });
});
