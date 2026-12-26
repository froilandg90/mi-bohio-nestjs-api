export interface OwnedDwellingDeletionData {
  dwellingIds: string[];
  imageIds: string[];
}

export const DWELLING_ACCOUNT_DELETION_REPOSITORY_PORT = Symbol(
  'DWELLING_ACCOUNT_DELETION_REPOSITORY_PORT',
);

export interface DwellingAccountDeletionRepositoryPort {
  findOwnedDeletionData(userId: string): Promise<OwnedDwellingDeletionData>;
  deleteOwnedData(userId: string, dwellingIds: string[]): Promise<void>;
}

export const DWELLING_IMAGE_STORAGE_PORT = Symbol(
  'DWELLING_IMAGE_STORAGE_PORT',
);

export interface DwellingImageStoragePort {
  deleteImage(publicId: string): Promise<void>;
}
