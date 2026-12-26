import { Inject, Injectable } from '@nestjs/common';
import { Dwelling } from '../../domain/entities/dwelling.entity.js';
import type { DwellingUpdateInput } from '../../domain/entities/dwelling.entity.js';
import type { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';
import {
  DwellingForbiddenError,
  DwellingImageDeletionFailedError,
  DwellingImageUploadFailedError,
  DwellingNotFoundError,
  InvalidDwellingDataError,
} from '../../domain/errors/dwelling.errors.js';
import { DWELLING_MUTATION_REPOSITORY_PORT } from '../ports/out/dwelling-mutation-repository.port.js';
import type { DwellingMutationRepositoryPort } from '../ports/out/dwelling-mutation-repository.port.js';
import { DWELLING_IMAGE_STORAGE_PORT } from '../ports/out/dwelling-account-deletion.port.js';
import type { DwellingImageStoragePort } from '../ports/out/dwelling-account-deletion.port.js';
import {
  DWELLING_CATALOG_LOOKUP_PORT,
  DWELLING_IMAGE_UPLOAD_PORT,
} from '../ports/out/dwelling-creation.port.js';
import type {
  DwellingCatalogLookupPort,
  DwellingImageUpload,
  DwellingImageUploadPort,
  DwellingUploadedImage,
} from '../ports/out/dwelling-creation.port.js';

export interface UpdateDwellingInput {
  dwellingId: string;
  userId: string;
  changes: DwellingUpdateInput;
  images: DwellingImageUpload[];
}

@Injectable()
export class UpdateDwellingUseCase {
  constructor(
    @Inject(DWELLING_MUTATION_REPOSITORY_PORT)
    private readonly dwellingRepository: DwellingMutationRepositoryPort,
    @Inject(DWELLING_CATALOG_LOOKUP_PORT)
    private readonly catalog: DwellingCatalogLookupPort,
    @Inject(DWELLING_IMAGE_UPLOAD_PORT)
    private readonly imageUpload: DwellingImageUploadPort,
    @Inject(DWELLING_IMAGE_STORAGE_PORT)
    private readonly imageStorage: DwellingImageStoragePort,
  ) {}

  async execute(input: UpdateDwellingInput): Promise<DwellingListing> {
    const current = await this.dwellingRepository.findById(input.dwellingId);
    if (!current) {
      throw new DwellingNotFoundError(input.dwellingId);
    }
    const currentProps = current.toPrimitives();
    if (currentProps.user.id !== input.userId) {
      throw new DwellingForbiddenError();
    }

    const changes = Dwelling.applyUpdate(currentProps, input.changes);
    await this.validateCatalogChanges(changes);

    const details = Array.isArray(changes.details)
      ? changes.details as Array<Record<string, unknown>>
      : undefined;
    if (input.images.length > 0 && !details) {
      throw new InvalidDwellingDataError(
        'Las imágenes nuevas deben asociarse a detalles del anuncio',
      );
    }
    if (details) {
      const currentImages = details.filter(hasImageUrl).length;
      if (currentImages + input.images.length > 5) {
        throw new InvalidDwellingDataError('Solo se permiten 5 fotos por anuncio');
      }
      const emptySlots = details.filter((detail) => !hasImageUrl(detail)).length;
      if (input.images.length > emptySlots) {
        throw new InvalidDwellingDataError(
          'Cada imagen debe corresponder a un detalle del anuncio',
        );
      }
    }

    const previousImageIds = imageIds(currentProps.details);
    const uploaded: DwellingUploadedImage[] = [];
    let updated: DwellingListing;
    try {
      for (const image of input.images) {
        uploaded.push(await this.imageUpload.uploadImage(image));
      }

      if (details && uploaded.length > 0) {
        changes.details = attachUploadedImages(details, uploaded);
      }

      const result = await this.dwellingRepository.updateOwned(
        input.dwellingId,
        input.userId,
        changes,
      );
      if (!result) {
        throw new DwellingNotFoundError(input.dwellingId);
      }
      updated = result;
    } catch (error) {
      const cleanup = await Promise.allSettled(
        uploaded.map((image) => this.imageStorage.deleteImage(image.publicId)),
      );
      if (cleanup.some((result) => result.status === 'rejected')) {
        throw new DwellingImageDeletionFailedError();
      }
      if (error instanceof Error) {
        throw error;
      }
      throw new DwellingImageUploadFailedError();
    }

    const retainedImageIds = imageIds(updated.toPrimitives().details);
    const removedImageIds = previousImageIds.filter(
      (imageId) => !retainedImageIds.includes(imageId),
    );
    const cleanup = await Promise.allSettled(
      removedImageIds.map((imageId) => this.imageStorage.deleteImage(imageId)),
    );
    if (cleanup.some((result) => result.status === 'rejected')) {
      throw new DwellingImageDeletionFailedError();
    }
    return updated;
  }

  private async validateCatalogChanges(
    changes: Record<string, unknown>,
  ): Promise<void> {
    if (
      typeof changes.currency === 'string' &&
      !(await this.catalog.isCurrencyEnabled(changes.currency))
    ) {
      throw new InvalidDwellingDataError(
        `La moneda ${changes.currency} no está disponible`,
      );
    }

    if (isRoof(changes.roof)) {
      const materialCodes = [
        ...new Set(changes.roof.sections.map((section) => section.materialCode)),
      ];
      const conditionCodes = [
        ...new Set(changes.roof.sections.map((section) => section.conditionCode)),
      ];
      if (
        !(await this.catalog.areRoofOptionsEnabled(materialCodes, conditionCodes))
      ) {
        throw new InvalidDwellingDataError(
          'El material o estado del techo no está habilitado',
        );
      }
    }
  }
}

function isRoof(
  value: unknown,
): value is {
  sections: Array<{ materialCode: string; conditionCode: string }>;
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'sections' in value &&
    Array.isArray(value.sections)
  );
}

function hasImageUrl(detail: Record<string, unknown>): boolean {
  return typeof detail.url === 'string' && detail.url.length > 0;
}

function imageIds(details: Array<Record<string, unknown>>): string[] {
  return [
    ...new Set(
      details
        .map((detail) => detail.external_id ?? detail.public_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    ),
  ];
}

function attachUploadedImages(
  details: Array<Record<string, unknown>>,
  uploaded: DwellingUploadedImage[],
): Array<Record<string, unknown>> {
  let index = 0;
  return details.map((detail) => {
    if (hasImageUrl(detail) || index >= uploaded.length) {
      return detail;
    }
    const image = uploaded[index++]!;
    const { public_id: _publicId, ...rest } = detail;
    return { ...rest, url: image.url, external_id: image.publicId };
  });
}
