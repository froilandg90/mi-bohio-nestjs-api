import { Inject, Injectable } from '@nestjs/common';
import { Dwelling } from '../../domain/entities/dwelling.entity.js';
import type {
  DwellingCreationInput,
} from '../../domain/entities/dwelling.entity.js';
import {
  DwellingImageDeletionFailedError,
  DwellingOwnerNotFoundError,
  InvalidDwellingDataError,
} from '../../domain/errors/dwelling.errors.js';
import {
  hasActiveFeaturedPlan,
  isWithinFreePublicationWindow,
  resolvePublicationEligibility,
} from '../../domain/services/publication-eligibility.policy.js';
import {
  DWELLING_CATALOG_LOOKUP_PORT,
  DWELLING_CREATE_REPOSITORY_PORT,
  DWELLING_IMAGE_UPLOAD_PORT,
  DWELLING_OWNER_LOOKUP_PORT,
} from '../ports/out/dwelling-creation.port.js';
import type {
  DwellingCatalogLookupPort,
  DwellingCreateRepositoryPort,
  DwellingImageUpload,
  DwellingImageUploadPort,
  DwellingOwnerLookupPort,
  DwellingUploadedImage,
} from '../ports/out/dwelling-creation.port.js';
import {
  DWELLING_IMAGE_STORAGE_PORT,
} from '../ports/out/dwelling-account-deletion.port.js';
import type {
  DwellingImageStoragePort,
} from '../ports/out/dwelling-account-deletion.port.js';
import {
  DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT,
  PUBLICATION_ACCOUNT_LOOKUP_PORT,
} from '../ports/out/publication-eligibility.port.js';
import type {
  DwellingPublicationEligibilityRepositoryPort,
  PublicationAccountLookupPort,
} from '../ports/out/publication-eligibility.port.js';
import type { DwellingListing } from '../../domain/entities/dwelling-listing.entity.js';

export interface CreateDwellingInput
  extends Omit<DwellingCreationInput, 'user' | 'publicationStatus' | 'publicationSource' | 'activatedAt' | 'activeUntil' | 'addonPrice' | 'addonCurrency' | 'now'> {
  userId: string;
  images: DwellingImageUpload[];
  referenceDate?: Date;
}

@Injectable()
export class CreateDwellingUseCase {
  constructor(
    @Inject(DWELLING_OWNER_LOOKUP_PORT)
    private readonly ownerLookup: DwellingOwnerLookupPort,
    @Inject(DWELLING_CATALOG_LOOKUP_PORT)
    private readonly catalog: DwellingCatalogLookupPort,
    @Inject(PUBLICATION_ACCOUNT_LOOKUP_PORT)
    private readonly publicationAccount: PublicationAccountLookupPort,
    @Inject(DWELLING_PUBLICATION_ELIGIBILITY_REPOSITORY_PORT)
    private readonly eligibilityRepository: DwellingPublicationEligibilityRepositoryPort,
    @Inject(DWELLING_CREATE_REPOSITORY_PORT)
    private readonly dwellingRepository: DwellingCreateRepositoryPort,
    @Inject(DWELLING_IMAGE_UPLOAD_PORT)
    private readonly imageUpload: DwellingImageUploadPort,
    @Inject(DWELLING_IMAGE_STORAGE_PORT)
    private readonly imageStorage: DwellingImageStoragePort,
  ) {}

  async execute(input: CreateDwellingInput): Promise<DwellingListing> {
    if (!/^[\da-f]{24}$/i.test(input.userId)) {
      throw new InvalidDwellingDataError('El identificador del usuario no es válido');
    }
    const now = input.referenceDate ?? new Date();
    const [owner, account] = await Promise.all([
      this.ownerLookup.findOwner(input.userId),
      this.publicationAccount.getForPublication(input.userId, now),
    ]);
    if (!owner) {
      throw new DwellingOwnerNotFoundError();
    }

    let eligibleListingCount = 0;
    if (account.included !== null) {
      if (hasActiveFeaturedPlan(account, now)) {
        eligibleListingCount =
          await this.eligibilityRepository.countActiveFeaturedListings(
            input.userId,
            now,
          );
      } else if (
        isWithinFreePublicationWindow(account, now) &&
        account.startedAt
      ) {
        eligibleListingCount =
          await this.eligibilityRepository.countListingsCreatedSince(
            input.userId,
            account.startedAt,
          );
      }
    }
    const eligibility = resolvePublicationEligibility(
      account,
      eligibleListingCount,
      now,
    );
    const isFeatured = hasActiveFeaturedPlan(account, now);
    const activeUntil = isFeatured
      ? account.expiresAt
      : freePublicationEnd(account);
    const publicationStatus = eligibility.covered ? 'ACTIVE' : 'INACTIVE';
    const publicationSource = eligibility.covered
      ? isFeatured
        ? 'FEATURED_PLAN'
        : 'FREE'
      : isFeatured
        ? 'ADDON'
        : 'FREE';

    const dwelling = Dwelling.create({
      ...input,
      user: {
        id: owner.id,
        name: owner.name || input.contact?.name || input.contacts?.[0]?.name || '',
        email: owner.email,
        phone: owner.phone,
      },
      publicationStatus,
      publicationSource,
      activatedAt: eligibility.covered ? now : undefined,
      activeUntil: eligibility.covered ? activeUntil : undefined,
      addonPrice: eligibility.covered ? undefined : eligibility.addonPrice ?? 50,
      addonCurrency: eligibility.covered
        ? undefined
        : eligibility.addonCurrency ?? 'CUP',
      now,
    } satisfies DwellingCreationInput);

    const props = dwelling.toPrimitives();
    const currencyRequired =
      props.listingType !== 'permuta' &&
      (props.source === 'M’Bohio' || props.price !== undefined);
    if (currencyRequired && !props.currency) {
      throw new InvalidDwellingDataError('La moneda es obligatoria');
    }
    if (
      props.currency &&
      !(await this.catalog.isCurrencyEnabled(props.currency))
    ) {
      throw new InvalidDwellingDataError(
        `La moneda ${props.currency} no está disponible`,
      );
    }

    const materialCodes = [
      ...new Set(props.roof.sections.map((section) => section.materialCode)),
    ];
    const conditionCodes = [
      ...new Set(props.roof.sections.map((section) => section.conditionCode)),
    ];
    if (
      !(await this.catalog.areRoofOptionsEnabled(materialCodes, conditionCodes))
    ) {
      throw new InvalidDwellingDataError(
        'El material o estado del techo no está habilitado',
      );
    }

    const imageFreeSlots = props.details.filter((detail) => !detail.url).length;
    if (
      input.images.length > 5 ||
      props.details.filter((detail) => detail.url).length + input.images.length > 5
    ) {
      throw new InvalidDwellingDataError(
        'Solo se permiten 5 fotos por anuncio',
      );
    }
    if (input.images.length > imageFreeSlots) {
      throw new InvalidDwellingDataError(
        'Cada imagen debe corresponder a un detalle del anuncio',
      );
    }

    const uploaded: DwellingUploadedImage[] = [];
    try {
      for (const image of input.images) {
        uploaded.push(await this.imageUpload.uploadImage(image));
      }
      dwelling.attachImages(uploaded);
      return await this.dwellingRepository.create(dwelling);
    } catch (error) {
      const cleanup = await Promise.allSettled(
        uploaded.map((image) => this.imageStorage.deleteImage(image.publicId)),
      );
      if (cleanup.some((result) => result.status === 'rejected')) {
        throw new DwellingImageDeletionFailedError();
      }
      throw error;
    }
  }
}

function freePublicationEnd(account: {
  startedAt?: Date;
  expiresAt?: Date;
  freePublicationWindowDays: number;
}): Date | undefined {
  if (!account.startedAt) {
    return undefined;
  }
  const end = new Date(account.startedAt);
  end.setUTCDate(end.getUTCDate() + account.freePublicationWindowDays);
  return account.expiresAt && account.expiresAt.getTime() < end.getTime()
    ? account.expiresAt
    : end;
}
