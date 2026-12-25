import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CatalogPlanRepositoryPort,
  PlanPublicationConfigPort,
} from '../ports/out/catalog-plan-repository.port.js';
import { CatalogPlan } from '../../domain/entities/catalog-plan.entity.js';
import { InvalidPublicationAllowanceError } from '../../domain/errors/catalog.errors.js';
import { ListVisibleCatalogPlansUseCase } from './list-visible-catalog-plans.use-case.js';

describe('ListVisibleCatalogPlansUseCase', () => {
  const findVisiblePlans =
    vi.fn<CatalogPlanRepositoryPort['findVisiblePlans']>();
  const findPublicationAllowance =
    vi.fn<CatalogPlanRepositoryPort['findPublicationAllowance']>();
  const repository: CatalogPlanRepositoryPort = {
    findVisiblePlans,
    findPublicationAllowance,
  };
  const config: PlanPublicationConfigPort = {
    freePlanActiveDays: 30,
    freePlanPublicationWindowDays: 15,
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns normalized visible plans without private price and currency fields', async () => {
    findVisiblePlans.mockResolvedValue([
      CatalogPlan.reconstitute({
        plan: 'FREE',
        description: 'Gratis',
        advantages: ['Publicar 1 anuncio'],
        visible: true,
        order: 1,
        price: 0,
        currency: 'CUP',
        capabilities: {
          publications: {},
          notifications: { dailyLimit: 1 },
        },
      }),
      CatalogPlan.reconstitute({
        plan: 'PAID',
        description: 'De pago',
        advantages: ['Hasta 4 anuncios'],
        visible: true,
        order: 2,
        price: 20,
        currency: 'USD',
        publicationAllowance: 4,
        capabilities: {
          publications: { included: 4 },
        },
      }),
    ]);

    const result = await new ListVisibleCatalogPlansUseCase(
      repository,
      config,
    ).execute();

    expect(result.data).toEqual([
      {
        plan: 'FREE',
        description: 'Gratis',
        advantages: ['Publicar 1 anuncio'],
        visible: true,
        capabilities: {
          publications: {
            included: 1,
            unlimited: false,
            periodDays: 30,
            visibleWindowDays: 15,
          },
          notifications: { dailyLimit: 1 },
        },
      },
      {
        plan: 'PAID',
        description: 'De pago',
        advantages: ['Hasta 4 anuncios'],
        visible: true,
        publicationAllowance: 4,
        capabilities: {
          publications: { included: 4, unlimited: false },
        },
      },
    ]);
    expect(findVisiblePlans).toHaveBeenCalledOnce();
    expect(findPublicationAllowance).not.toHaveBeenCalled();
  });

  it('returns an empty data array when no plan is public', async () => {
    findVisiblePlans.mockResolvedValue([]);

    await expect(
      new ListVisibleCatalogPlansUseCase(repository, config).execute(),
    ).resolves.toEqual({ data: [] });
  });

  it('rejects invalid publication allowances with the domain error', async () => {
    findVisiblePlans.mockResolvedValue([
      CatalogPlan.reconstitute({
        plan: 'PAID',
        visible: true,
        capabilities: {
          publications: { included: 0 },
        },
      }),
    ]);

    await expect(
      new ListVisibleCatalogPlansUseCase(repository, config).execute(),
    ).rejects.toThrow(InvalidPublicationAllowanceError);
  });
});
