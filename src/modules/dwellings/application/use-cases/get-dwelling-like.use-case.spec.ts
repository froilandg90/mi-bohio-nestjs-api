import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DwellingLikeRepositoryPort } from '../ports/out/dwelling-interaction.port.js';
import { GetDwellingLikeUseCase } from './get-dwelling-like.use-case.js';
import { ToggleDwellingLikeUseCase } from './toggle-dwelling-like.use-case.js';

describe('dwelling like use cases', () => {
  const getLikeState = vi.fn<DwellingLikeRepositoryPort['getLikeState']>();
  const toggleLike = vi.fn<DwellingLikeRepositoryPort['toggleLike']>();
  const repository: DwellingLikeRepositoryPort = { getLikeState, toggleLike };
  let getUseCase: GetDwellingLikeUseCase;
  let toggleUseCase: ToggleDwellingLikeUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    getUseCase = new GetDwellingLikeUseCase(repository);
    toggleUseCase = new ToggleDwellingLikeUseCase(repository);
  });

  it('returns the repository like state', async () => {
    getLikeState.mockResolvedValue({ liked: true, likesCount: 7 });

    await expect(
      getUseCase.execute('66f000000000000000000001', '66f000000000000000000002'),
    ).resolves.toEqual({ liked: true, likesCount: 7 });
  });

  it('delegates toggle semantics without changing the response shape', async () => {
    toggleLike.mockResolvedValue({ liked: false, likesCount: 2 });

    await expect(
      toggleUseCase.execute('66f000000000000000000001', '66f000000000000000000002'),
    ).resolves.toEqual({ liked: false, likesCount: 2 });
  });

  it('rejects non-ObjectId authenticated user ids before persistence access', async () => {
    expect(() =>
      getUseCase.execute('66f000000000000000000001', 'not-an-object-id'),
    ).toThrow(expect.objectContaining({ kind: 'VALIDATION' }));
    expect(getLikeState).not.toHaveBeenCalled();
  });
});
