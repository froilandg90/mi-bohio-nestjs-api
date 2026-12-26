import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';
import type {
  DwellingCatalogLookupPort,
  DwellingCreateRepositoryPort,
  DwellingImageUploadPort,
  DwellingOwnerLookupPort,
} from '../ports/out/dwelling-creation.port.js';
import type { DwellingImageStoragePort } from '../ports/out/dwelling-account-deletion.port.js';
import type {
  DwellingPublicationEligibilityRepositoryPort,
  PublicationAccountLookupPort,
} from '../ports/out/publication-eligibility.port.js';
import { CreateDwellingUseCase } from './create-dwelling.use-case.js';

describe('CreateDwellingUseCase', () => {
  const findOwner = vi.fn<DwellingOwnerLookupPort['findOwner']>();
  const isCurrencyEnabled = vi.fn<DwellingCatalogLookupPort['isCurrencyEnabled']>();
  const areRoofOptionsEnabled = vi.fn<DwellingCatalogLookupPort['areRoofOptionsEnabled']>();
  const getForPublication = vi.fn<PublicationAccountLookupPort['getForPublication']>();
  const countActiveFeaturedListings =
    vi.fn<DwellingPublicationEligibilityRepositoryPort['countActiveFeaturedListings']>();
  const countListingsCreatedSince =
    vi.fn<DwellingPublicationEligibilityRepositoryPort['countListingsCreatedSince']>();
  const create = vi.fn<DwellingCreateRepositoryPort['create']>();
  const uploadImage = vi.fn<DwellingImageUploadPort['uploadImage']>();
  const deleteImage = vi.fn<DwellingImageStoragePort['deleteImage']>();
  const useCase = () =>
    new CreateDwellingUseCase(
      { findOwner },
      { isCurrencyEnabled, areRoofOptionsEnabled },
      { getForPublication },
      { countActiveFeaturedListings, countListingsCreatedSince },
      { create },
      { uploadImage },
      { deleteImage },
    );

  beforeEach(() => {
    vi.resetAllMocks();
    findOwner.mockResolvedValue({
      id: '66f000000000000000000002',
      name: 'Owner',
      email: 'owner@example.com',
      phone: '+5350000000',
    });
    getForPublication.mockResolvedValue({
      plan: 'FREE',
      status: 'ACTIVE',
      startedAt: new Date('2026-12-25T00:00:00.000Z'),
      expiresAt: new Date('2027-01-24T00:00:00.000Z'),
      included: 1,
      freePublicationWindowDays: 15,
    });
    countActiveFeaturedListings.mockResolvedValue(0);
    countListingsCreatedSince.mockResolvedValue(0);
    isCurrencyEnabled.mockResolvedValue(true);
    areRoofOptionsEnabled.mockResolvedValue(true);
    create.mockResolvedValue({} as DwellingListing);
    uploadImage.mockResolvedValue({
      url: 'https://images.example/home.jpg',
      publicId: 'vivienda360/home',
    });
    deleteImage.mockResolvedValue();
  });

  it('recomputes publication coverage and persists the server-owned user', async () => {
    const result = await useCase().execute(createInput());

    expect(result).toBeDefined();
    expect(create).toHaveBeenCalledOnce();
    const savedDwelling = create.mock.calls[0]![0].toPrimitives();
    expect(savedDwelling.publicationStatus).toBe('ACTIVE');
    expect(savedDwelling.publicationSource).toBe('FREE');
    expect(savedDwelling.user).toMatchObject({
      id: '66f000000000000000000002',
      email: 'owner@example.com',
    });
    expect(countListingsCreatedSince).toHaveBeenCalledOnce();
  });

  it('creates an inactive listing when the free publication allowance is exhausted', async () => {
    countListingsCreatedSince.mockResolvedValue(1);

    await useCase().execute(createInput());

    expect(create.mock.calls[0]![0].toPrimitives()).toMatchObject({
      publicationStatus: 'INACTIVE',
      publicationSource: 'FREE',
      addonPrice: 50,
      addonCurrency: 'CUP',
    });
  });

  it('compensates uploaded images if persistence fails', async () => {
    create.mockRejectedValue(new Error('database unavailable'));
    const input = createInput();
    input.images = [
      {
        bytes: new Uint8Array([0xff, 0xd8, 0xff]),
        contentType: 'image/jpeg',
        filename: 'home.jpg',
      },
    ];

    await expect(useCase().execute(input)).rejects.toThrow('database unavailable');
    expect(uploadImage).toHaveBeenCalledOnce();
    expect(deleteImage).toHaveBeenCalledWith('vivienda360/home');
  });
});

function createInput() {
  return {
    userId: '66f000000000000000000002',
    location: { address: 'Calle 1', division: 'Centro', town: 'Playa', province: 'La Habana' },
    contact: { name: 'Owner', phone: '+5350000000' },
    details: [{ place: 'Fachada', amount: 1 }],
    features: { floor: 1 },
    roof: {
      composition: 'COMPLETE' as const,
      sections: [{ materialCode: 'TILE', conditionCode: 'GOOD', places: [] }],
    },
    listingType: 'venta' as const,
    price: 1000,
    currency: 'CUP',
    images: [],
    referenceDate: new Date('2026-12-26T00:00:00.000Z'),
  };
}
