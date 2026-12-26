import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';
import { DwellingReport } from '../../domain/entities/dwelling-report.entity.js';
import {
  DwellingForbiddenError,
  DwellingImageDeletionFailedError,
  DwellingNotFoundError,
  InvalidDwellingDataError,
} from '../../domain/errors/dwelling.errors.js';
import type { DwellingDetailRepositoryPort } from '../ports/out/dwelling-detail.port.js';
import type { DwellingMutationRepositoryPort } from '../ports/out/dwelling-mutation-repository.port.js';
import type { DwellingReportRepositoryPort } from '../ports/out/dwelling-report-repository.port.js';
import type { DwellingImageStoragePort } from '../ports/out/dwelling-account-deletion.port.js';
import type {
  DwellingCatalogLookupPort,
  DwellingImageUploadPort,
} from '../ports/out/dwelling-creation.port.js';
import type {
  DwellingPublicationEligibilityRepositoryPort,
  PublicationAccountLookupPort,
} from '../ports/out/publication-eligibility.port.js';
import { ActivateDwellingUseCase } from './activate-dwelling.use-case.js';
import { CreateDwellingReportUseCase } from './create-dwelling-report.use-case.js';
import { DeactivateDwellingUseCase } from './deactivate-dwelling.use-case.js';
import { DeleteDwellingUseCase } from './delete-dwelling.use-case.js';
import { UpdateDwellingUseCase } from './update-dwelling.use-case.js';

const dwellingId = '66f000000000000000000001';
const ownerId = '66f000000000000000000002';

describe('Dwelling mutation use cases', () => {
  const findDwelling = vi.fn<DwellingDetailRepositoryPort['findById']>();
  const createReport = vi.fn<DwellingReportRepositoryPort['create']>();
  const findById = vi.fn<DwellingMutationRepositoryPort['findById']>();
  const updateOwned = vi.fn<DwellingMutationRepositoryPort['updateOwned']>();
  const deleteOwned = vi.fn<DwellingMutationRepositoryPort['deleteOwned']>();
  const deleteImage = vi.fn<DwellingImageStoragePort['deleteImage']>();
  const uploadImage = vi.fn<DwellingImageUploadPort['uploadImage']>();
  const isCurrencyEnabled = vi.fn<DwellingCatalogLookupPort['isCurrencyEnabled']>();
  const areRoofOptionsEnabled =
    vi.fn<DwellingCatalogLookupPort['areRoofOptionsEnabled']>();
  const getForPublication =
    vi.fn<PublicationAccountLookupPort['getForPublication']>();
  const countActiveFeaturedListings =
    vi.fn<DwellingPublicationEligibilityRepositoryPort['countActiveFeaturedListings']>();
  const countListingsCreatedSince =
    vi.fn<DwellingPublicationEligibilityRepositoryPort['countListingsCreatedSince']>();

  beforeEach(() => {
    vi.resetAllMocks();
    findDwelling.mockResolvedValue(makeDwelling());
    findById.mockResolvedValue(makeDwelling());
    createReport.mockImplementation(async (report) => report);
    updateOwned.mockResolvedValue(makeDwelling());
    deleteOwned.mockResolvedValue(true);
    deleteImage.mockResolvedValue();
    uploadImage.mockResolvedValue({
      url: 'https://images.example/new.jpg',
      publicId: 'vivienda360/new',
    });
    isCurrencyEnabled.mockResolvedValue(true);
    areRoofOptionsEnabled.mockResolvedValue(true);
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
  });

  it('creates a dwelling report with owner and reporter snapshots', async () => {
    const useCase = new CreateDwellingReportUseCase(
      { findById: findDwelling, recordViewOnce: vi.fn() },
      { create: createReport },
    );

    const report = await useCase.execute({
      dwellingId,
      reporter: {
        id: ownerId,
        username: 'Reporter',
        email: 'reporter@example.com',
      },
      reason: 'OTROS',
      description: '  Revisar publicación  ',
    });

    expect(createReport).toHaveBeenCalledOnce();
    expect(createReport.mock.calls[0]![0].toPrimitives()).toMatchObject({
      dwellingId,
      dwellingOwner: { id: ownerId, email: 'owner@example.com' },
      reporter: { id: ownerId, email: 'reporter@example.com' },
      reason: 'OTROS',
      description: 'Revisar publicación',
    });
    expect(report).toBeInstanceOf(DwellingReport);
  });

  it('rejects a report for a dwelling that does not exist', async () => {
    findDwelling.mockResolvedValue(null);
    const useCase = new CreateDwellingReportUseCase(
      { findById: findDwelling, recordViewOnce: vi.fn() },
      { create: createReport },
    );

    await expect(useCase.execute({
      dwellingId,
      reporter: {
        id: ownerId,
        username: 'Reporter',
        email: 'reporter@example.com',
      },
      reason: 'OTROS',
    })).rejects.toBeInstanceOf(DwellingNotFoundError);
    expect(createReport).not.toHaveBeenCalled();
  });

  it('updates owned fields, uploads new details images, and removes replaced images after persistence', async () => {
    const updated = makeDwelling({
      details: [{
        place: 'Sala',
        amount: 1,
        url: 'https://images.example/new.jpg',
        external_id: 'vivienda360/new',
      }],
    });
    updateOwned.mockResolvedValue(updated);
    const useCase = new UpdateDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { isCurrencyEnabled, areRoofOptionsEnabled },
      { uploadImage },
      { deleteImage },
    );

    await useCase.execute({
      dwellingId,
      userId: ownerId,
      changes: {
        price: null,
        currency: null,
        details: [{ place: 'Sala', amount: 1 }],
      },
      images: [{
        bytes: new Uint8Array([0xff, 0xd8, 0xff]),
        contentType: 'image/jpeg',
        filename: 'room.jpg',
      }],
    });

    expect(updateOwned).toHaveBeenCalledOnce();
    expect(updateOwned.mock.calls[0]![2]).toMatchObject({
      price: null,
      currency: null,
      details: [{
        url: 'https://images.example/new.jpg',
        external_id: 'vivienda360/new',
      }],
    });
    expect(deleteImage).toHaveBeenCalledWith('vivienda360/old');
  });

  it('compensates uploaded images when the owned update fails', async () => {
    updateOwned.mockRejectedValue(new Error('database unavailable'));
    const useCase = new UpdateDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { isCurrencyEnabled, areRoofOptionsEnabled },
      { uploadImage },
      { deleteImage },
    );

    await expect(useCase.execute({
      dwellingId,
      userId: ownerId,
      changes: { details: [{ place: 'Sala', amount: 1 }] },
      images: [{
        bytes: new Uint8Array([0xff, 0xd8, 0xff]),
        contentType: 'image/jpeg',
        filename: 'room.jpg',
      }],
    })).rejects.toThrow('database unavailable');
    expect(deleteImage).toHaveBeenCalledWith('vivienda360/new');
  });

  it('rejects an update from a non-owner before uploading anything', async () => {
    const useCase = new UpdateDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { isCurrencyEnabled, areRoofOptionsEnabled },
      { uploadImage },
      { deleteImage },
    );

    await expect(useCase.execute({
      dwellingId,
      userId: '66f000000000000000000003',
      changes: { remark: 'Unauthorized' },
      images: [],
    })).rejects.toBeInstanceOf(DwellingForbiddenError);
    expect(uploadImage).not.toHaveBeenCalled();
    expect(updateOwned).not.toHaveBeenCalled();
  });

  it('deletes Cloudinary images and the dwelling, preserving reporting policy in the adapter', async () => {
    const useCase = new DeleteDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { deleteImage },
    );

    await useCase.execute({ dwellingId, userId: ownerId });

    expect(deleteImage).toHaveBeenCalledWith('vivienda360/old');
    expect(deleteOwned).toHaveBeenCalledWith(dwellingId, ownerId);
  });

  it('does not delete the dwelling when Cloudinary image destruction fails', async () => {
    deleteImage.mockRejectedValue(new Error('Cloudinary unavailable'));
    const useCase = new DeleteDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { deleteImage },
    );

    await expect(useCase.execute({
      dwellingId,
      userId: ownerId,
    })).rejects.toBeInstanceOf(DwellingImageDeletionFailedError);
    expect(deleteOwned).not.toHaveBeenCalled();
  });

  it('recomputes free coverage and persists activation metadata', async () => {
    const useCase = new ActivateDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { getForPublication },
      { countActiveFeaturedListings, countListingsCreatedSince },
    );

    await useCase.execute({
      dwellingId,
      userId: ownerId,
      referenceDate: new Date('2026-12-26T00:00:00.000Z'),
    });

    expect(countListingsCreatedSince).toHaveBeenCalledWith(
      ownerId,
      new Date('2026-12-25T00:00:00.000Z'),
      dwellingId,
    );
    expect(updateOwned.mock.calls[0]![2]).toMatchObject({
      publicationStatus: 'ACTIVE',
      publicationSource: 'FREE',
      addonPrice: null,
      addonCurrency: null,
    });
  });

  it('does not activate when the recomputed publication allowance is exhausted', async () => {
    countListingsCreatedSince.mockResolvedValue(1);
    const useCase = new ActivateDwellingUseCase(
      { findById, updateOwned, deleteOwned },
      { getForPublication },
      { countActiveFeaturedListings, countListingsCreatedSince },
    );

    await expect(useCase.execute({
      dwellingId,
      userId: ownerId,
      referenceDate: new Date('2026-12-26T00:00:00.000Z'),
    })).rejects.toBeInstanceOf(InvalidDwellingDataError);
    expect(updateOwned).not.toHaveBeenCalled();
  });

  it('deactivates an owned dwelling without changing its other publication metadata', async () => {
    const useCase = new DeactivateDwellingUseCase({
      findById,
      updateOwned,
      deleteOwned,
    });

    await useCase.execute({ dwellingId, userId: ownerId });

    expect(updateOwned).toHaveBeenCalledWith(
      dwellingId,
      ownerId,
      { publicationStatus: 'INACTIVE' },
    );
  });
});

function makeDwelling(
  overrides: Partial<Parameters<typeof DwellingListing.reconstitute>[0]> = {},
): DwellingListing {
  return DwellingListing.reconstitute({
    id: dwellingId,
    location: {
      address: 'Calle 1',
      division: 'Centro',
      town: 'Playa',
      province: 'La Habana',
    },
    contact: { name: 'Owner', phone: '+5350000000' },
    contacts: [{ name: 'Owner', phones: ['+5350000000'] }],
    details: [{
      place: 'Sala',
      amount: 1,
      url: 'https://images.example/old.jpg',
      external_id: 'vivienda360/old',
    }],
    features: { category: 'casa', floor: 1 },
    listingType: 'venta',
    user: { id: ownerId, name: 'Owner', email: 'owner@example.com' },
    price: 25000,
    currency: 'CUP',
    likesCount: 0,
    popular: false,
    publicationStatus: 'INACTIVE',
    publicationSource: 'FREE',
    source: 'M’Bohio',
    link: '',
    viewsCount: 0,
    ...overrides,
  });
}
