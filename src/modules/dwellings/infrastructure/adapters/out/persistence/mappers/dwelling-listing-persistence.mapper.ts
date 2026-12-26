import { DwellingListing } from '../../../../../domain/entities/dwelling-listing.entity.js';
import type {
  DwellingListingContact,
  DwellingListingDetail,
} from '../../../../../domain/entities/dwelling-listing.entity.js';

export class DwellingListingPersistenceMapper {
  static toDomain(row: Record<string, unknown> & { _id: unknown }): DwellingListing {
    const listingType = readString(row.listingType, '');
    const details = Array.isArray(row.details)
      ? row.details.map((value) => {
          const detail = asRecord(value);
          const externalId = readOptionalString(detail.external_id);
          const publicId = readOptionalString(detail.public_id);
          return {
            ...detail,
            external_id: externalId ?? publicId,
            public_id: externalId ?? publicId,
          } as DwellingListingDetail;
        })
      : [];
    const contact = mapContact(row.contact);
    const contacts = Array.isArray(row.contacts) && row.contacts.length > 0
      ? row.contacts.map(mapContact)
      : [contact];

    return DwellingListing.reconstitute({
      id: String(row._id),
      location: asRecord(row.location),
      contact,
      contacts,
      details,
      features: asRecord(row.features),
      listingType,
      user: asRecord(row.user),
      price: row.price == null ? undefined : Number(row.price),
      exchangeRequirements: readOptionalString(row.exchangeRequirements),
      remark: readOptionalString(row.remark),
      likesCount: Number(row.likesCount ?? 0),
      popular: Boolean(row.popular),
      createdAt: readDate(row.createdAt),
      currency: readOptionalString(row.currency),
      publicationStatus: readString(row.publicationStatus, 'ACTIVE'),
      publicationSource: readOptionalString(row.publicationSource),
      activatedAt: readDate(row.activatedAt),
      activeUntil: readDate(row.activeUntil),
      addonPrice: row.addonPrice == null ? undefined : Number(row.addonPrice),
      addonCurrency: readOptionalString(row.addonCurrency),
      source: readString(row.source, 'M’Bohio'),
      link: readString(row.link, ''),
      viewsCount: Number(row.viewsCount ?? 0),
      roof: normalizeRoof(row.roof),
      expirationNoticeSentAt: readDate(row.expirationNoticeSentAt),
    });
  }
}

function mapContact(value: unknown): DwellingListingContact {
  const contact = asRecord(value);
  const phones = Array.isArray(contact.phones)
    ? contact.phones.filter((phone): phone is string => typeof phone === 'string')
    : undefined;

  return {
    name: readString(contact.name, ''),
    phone: readOptionalString(contact.phone),
    phones,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function asOptionalRecord(
  value: unknown,
): Record<string, unknown> | undefined {
  return value === undefined || value === null ? undefined : asRecord(value);
}

function normalizeRoof(value: unknown): Record<string, unknown> | undefined {
  const roof = asOptionalRecord(value);
  if (
    !roof ||
    typeof roof.composition !== 'string' ||
    !Array.isArray(roof.sections) ||
    roof.sections.length === 0
  ) {
    return undefined;
  }

  try {
    const sections = roof.sections.map((value) => {
      const section = asRecord(value);
      if (typeof section.materialCode !== 'string' ||
        typeof section.conditionCode !== 'string') {
        throw new Error('Invalid roof section');
      }

      const rawPlaces = section.places ?? [];
      if (
        !Array.isArray(rawPlaces) ||
        rawPlaces.some((place) => typeof place !== 'string')
      ) {
        throw new Error('Invalid roof places');
      }
      const places = [...new Set(
        rawPlaces.map((place: string) => place.trim()).filter(Boolean),
      )];
      return {
        materialCode: section.materialCode.trim().toUpperCase(),
        conditionCode: section.conditionCode.trim().toUpperCase(),
        places,
      };
    });

    if (
      sections.some((section) =>
        !section.materialCode || !section.conditionCode
      )
    ) {
      return undefined;
    }

    if (roof.composition === 'COMPLETE') {
      if (sections.length !== 1 || sections[0]!.places.length > 0) {
        return undefined;
      }
    } else if (roof.composition === 'MIXED') {
      const allPlaces = sections.flatMap((section) =>
        section.places.map((place) => place.toLocaleLowerCase('es'))
      );
      if (
        sections.length < 2 ||
        sections.some((section) => section.places.length === 0) ||
        new Set(sections.map((section) => section.materialCode)).size < 2 ||
        new Set(allPlaces).size !== allPlaces.length
      ) {
        return undefined;
      }
    } else {
      return undefined;
    }

    return { composition: roof.composition, sections };
  } catch {
    return undefined;
  }
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function readOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function readDate(value: unknown): Date | undefined {
  if (value instanceof Date) {
    return new Date(value);
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }
  return undefined;
}
