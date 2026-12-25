import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CatalogPlanRepositoryPort,
  PlanPublicationConfigPort,
} from '../ports/out/catalog-plan-repository.port.js';
import { GetPlanPublicationCapabilitiesUseCase } from './get-plan-publication-capabilities.use-case.js';

describe('GetPlanPublicationCapabilitiesUseCase', () => {
  const findPublicationAllowance =
    vi.fn<CatalogPlanRepositoryPort['findPublicationAllowance']>();
  const repository: CatalogPlanRepositoryPort = {
    findVisiblePlans: vi.fn(),
    findPublicationAllowance,
  };
  const config: PlanPublicationConfigPort = {
    freePlanActiveDays: 30,
    freePlanPublicationWindowDays: 15,
  };
  let useCase: GetPlanPublicationCapabilitiesUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new GetPlanPublicationCapabilitiesUseCase(repository, config);
  });

  it('uses the FREE defaults when the catalog record omits the allowance', async () => {
    findPublicationAllowance.mockResolvedValue({});

    await expect(useCase.execute('FREE')).resolves.toEqual({
      included: 1,
      periodDays: 30,
      visibleWindowDays: 15,
    });
  });

  it('maps DESTACADO subscriptions to the PAID catalog plan', async () => {
    findPublicationAllowance.mockResolvedValue({
      included: 7,
    });

    await expect(useCase.execute('DESTACADO')).resolves.toEqual({
      included: 7,
    });
    expect(findPublicationAllowance).toHaveBeenCalledWith('PAID');
  });
});
