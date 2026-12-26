import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';
import type { DwellingDetailRepositoryPort } from '../ports/out/dwelling-detail.port.js';
import { GetDwellingDetailUseCase } from './get-dwelling-detail.use-case.js';

describe('GetDwellingDetailUseCase', () => {
  const findById = vi.fn<DwellingDetailRepositoryPort['findById']>();
  const recordViewOnce = vi.fn<DwellingDetailRepositoryPort['recordViewOnce']>();
  const repository: DwellingDetailRepositoryPort = { findById, recordViewOnce };
  let useCase: GetDwellingDetailUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new GetDwellingDetailUseCase(repository);
  });

  it('records an authenticated view once through the persistence port', async () => {
    findById.mockResolvedValue(listing({}));
    recordViewOnce.mockResolvedValue(4);

    const result = await useCase.execute({
      dwellingId: '66f000000000000000000001',
      user: { id: '66f000000000000000000002', email: 'visitor@example.com' },
    });

    expect(result.viewsCount).toBe(4);
    expect(recordViewOnce).toHaveBeenCalledWith(
      '66f000000000000000000001',
      '66f000000000000000000002',
    );
  });

  it('does not persist anonymous views', async () => {
    findById.mockResolvedValue(listing({}));

    const result = await useCase.execute({
      dwellingId: '66f000000000000000000001',
    });

    expect(result.viewsCount).toBe(3);
    expect(recordViewOnce).not.toHaveBeenCalled();
  });

  it('hides an inactive dwelling from anonymous visitors and denies other users', async () => {
    findById.mockResolvedValue(
      listing({
        publicationStatus: 'INACTIVE',
        user: { id: '66f000000000000000000003', name: 'Owner', email: 'owner@example.com' },
      }),
    );

    await expect(
      useCase.execute({ dwellingId: '66f000000000000000000001' }),
    ).rejects.toMatchObject({ kind: 'NOT_FOUND' });
    await expect(
      useCase.execute({
        dwellingId: '66f000000000000000000001',
        user: { id: '66f000000000000000000002', email: 'visitor@example.com' },
      }),
    ).rejects.toMatchObject({ kind: 'FORBIDDEN' });
    expect(recordViewOnce).not.toHaveBeenCalled();
  });
});

function listing(
  overrides: Partial<Parameters<typeof DwellingListing.reconstitute>[0]>,
): DwellingListing {
  return DwellingListing.reconstitute({
    id: '66f000000000000000000001',
    location: {},
    contact: { name: 'Owner', phone: '+5350000000' },
    contacts: [{ name: 'Owner', phones: ['+5350000000'] }],
    details: [],
    features: {},
    listingType: 'venta',
    user: {
      id: '66f000000000000000000003',
      name: 'Owner',
      email: 'owner@example.com',
    },
    likesCount: 0,
    popular: false,
    publicationStatus: 'ACTIVE',
    source: 'M’Bohio',
    link: '',
    viewsCount: 3,
    ...overrides,
  });
}
