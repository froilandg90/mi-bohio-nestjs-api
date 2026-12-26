import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DwellingAccountDeletionRepositoryPort,
  DwellingImageStoragePort,
} from '../ports/out/dwelling-account-deletion.port.js';
import { DeleteUserDwellingsUseCase } from './delete-user-dwellings.use-case.js';

describe('DeleteUserDwellingsUseCase', () => {
  const findOwnedDeletionData =
    vi.fn<DwellingAccountDeletionRepositoryPort['findOwnedDeletionData']>();
  const deleteOwnedData =
    vi.fn<DwellingAccountDeletionRepositoryPort['deleteOwnedData']>();
  const repository: DwellingAccountDeletionRepositoryPort = {
    findOwnedDeletionData,
    deleteOwnedData,
  };
  const deleteImage = vi.fn<DwellingImageStoragePort['deleteImage']>();
  const imageStorage: DwellingImageStoragePort = { deleteImage };
  let useCase: DeleteUserDwellingsUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new DeleteUserDwellingsUseCase(repository, imageStorage);
    findOwnedDeletionData.mockResolvedValue({
      dwellingIds: ['dwelling-1'],
      imageIds: ['folder/image-1', 'folder/image-2'],
    });
    deleteImage.mockResolvedValue();
    deleteOwnedData.mockResolvedValue();
  });

  it('deletes unique images before removing listings and interactions', async () => {
    const events: string[] = [];
    deleteImage.mockImplementation(async (id) => {
      events.push(`image:${id}`);
    });
    deleteOwnedData.mockImplementation(async () => {
      events.push('database');
    });

    await useCase.execute('user-1');

    expect(events).toEqual([
      'image:folder/image-1',
      'image:folder/image-2',
      'database',
    ]);
    expect(deleteOwnedData).toHaveBeenCalledWith('user-1', ['dwelling-1']);
  });

  it('leaves database records intact if image deletion fails', async () => {
    deleteImage.mockRejectedValue(new Error('Cloudinary failure'));

    await expect(useCase.execute('user-1')).rejects.toThrow(
      'Cloudinary failure',
    );
    expect(deleteOwnedData).not.toHaveBeenCalled();
  });
});
