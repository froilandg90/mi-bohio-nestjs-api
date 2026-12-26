import { Inject, Injectable } from '@nestjs/common';
import {
  DWELLING_ACCOUNT_DELETION_REPOSITORY_PORT,
  DWELLING_IMAGE_STORAGE_PORT,
} from '../ports/out/dwelling-account-deletion.port.js';
import type {
  DwellingAccountDeletionRepositoryPort,
  DwellingImageStoragePort,
} from '../ports/out/dwelling-account-deletion.port.js';

@Injectable()
export class DeleteUserDwellingsUseCase {
  constructor(
    @Inject(DWELLING_ACCOUNT_DELETION_REPOSITORY_PORT)
    private readonly repository: DwellingAccountDeletionRepositoryPort,
    @Inject(DWELLING_IMAGE_STORAGE_PORT)
    private readonly imageStorage: DwellingImageStoragePort,
  ) {}

  async execute(userId: string): Promise<void> {
    const data = await this.repository.findOwnedDeletionData(userId);
    for (const imageId of data.imageIds) {
      await this.imageStorage.deleteImage(imageId);
    }

    await this.repository.deleteOwnedData(userId, data.dwellingIds);
  }
}
