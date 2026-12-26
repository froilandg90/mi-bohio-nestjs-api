import { InvalidDwellingDataError } from '../errors/dwelling.errors.js';
import type { DwellingListingProps } from './dwelling-listing.entity.js';

export type DwellingListingType = 'venta' | 'permuta' | 'ambas';
export type DwellingPublicationStatus = 'ACTIVE' | 'INACTIVE';
export type DwellingPublicationSource = 'FREE' | 'FEATURED_PLAN' | 'ADDON';
export type DwellingSource =
  | 'Facebook'
  | 'Telegram'
  | 'WhatsApp'
  | 'Instagram'
  | 'Revolico'
  | 'M’Bohio';

export interface DwellingContact {
  name: string;
  phone?: string;
  phones?: string[];
}

export interface DwellingImage {
  url: string;
  publicId: string;
}

export interface DwellingCreationInput {
  location: Record<string, unknown>;
  contact?: DwellingContact;
  contacts?: DwellingContact[];
  details: Array<Record<string, unknown> & { place: string; amount: number }>;
  features: Record<string, unknown>;
  roof: {
    composition: 'COMPLETE' | 'MIXED';
    sections: Array<{
      materialCode: string;
      conditionCode: string;
      places: string[];
    }>;
  };
  listingType: DwellingListingType;
  user: { id: string; name: string; email: string; phone?: string };
  price?: number | null;
  currency?: string | null;
  exchangeRequirements?: string;
  remark?: string;
  source?: DwellingSource;
  link?: string;
  publicationStatus: DwellingPublicationStatus;
  publicationSource: DwellingPublicationSource;
  activatedAt?: Date;
  activeUntil?: Date;
  addonPrice?: number;
  addonCurrency?: string;
  now: Date;
}

export interface DwellingProps {
  id?: string;
  createdAt?: Date;
  location: Record<string, unknown>;
  contact: DwellingContact;
  contacts: DwellingContact[];
  details: Array<Record<string, unknown>>;
  features: Record<string, unknown>;
  roof: DwellingCreationInput['roof'];
  listingType: DwellingListingType;
  user: DwellingCreationInput['user'];
  price?: number;
  currency?: string;
  exchangeRequirements?: string;
  remark?: string;
  source: DwellingSource;
  link: string;
  likesCount: number;
  viewsCount: number;
  popular: boolean;
  publicationStatus: DwellingPublicationStatus;
  publicationSource: DwellingPublicationSource;
  activatedAt?: Date;
  activeUntil?: Date;
  addonPrice?: number;
  addonCurrency?: string;
}

export interface DwellingUpdateInput {
  location?: Record<string, unknown>;
  remark?: string;
  price?: number | null;
  currency?: string | null;
  contact?: DwellingContact;
  contacts?: DwellingContact[];
  details?: Array<Record<string, unknown> & { place: string; amount: number }>;
  features?: Record<string, unknown>;
  roof?: DwellingCreationInput['roof'];
  listingType?: DwellingListingType;
  exchangeRequirements?: string;
  source?: DwellingSource;
  link?: string;
}

const SOURCES = new Set<DwellingSource>([
  'Facebook',
  'Telegram',
  'WhatsApp',
  'Instagram',
  'Revolico',
  'M’Bohio',
]);

export class Dwelling {
  private constructor(private props: DwellingProps) {}

  static reconstitute(props: DwellingProps): Dwelling {
    return new Dwelling({
      ...props,
      createdAt: props.createdAt ? new Date(props.createdAt) : undefined,
      location: { ...props.location },
      contact: { ...props.contact },
      contacts: props.contacts.map((contact) => ({
        ...contact,
        phones: contact.phones ? [...contact.phones] : undefined,
      })),
      details: props.details.map((detail) => ({ ...detail })),
      features: { ...props.features },
      roof: {
        composition: props.roof.composition,
        sections: props.roof.sections.map((section) => ({
          ...section,
          places: [...section.places],
        })),
      },
      user: { ...props.user },
    });
  }

  static create(input: DwellingCreationInput): Dwelling {
    const source = input.source ?? 'M’Bohio';
    if (!SOURCES.has(source)) {
      throw new InvalidDwellingDataError('La fuente del anuncio no es válida');
    }

    const contacts = normalizeContacts(
      input.contacts?.length ? input.contacts : input.contact ? [input.contact] : [],
      source,
    );
    const link = source === 'M’Bohio' ? '' : (input.link ?? '').trim();
    if (source !== 'M’Bohio' && !isHttpUrl(link)) {
      throw new InvalidDwellingDataError(
        'El enlace del anuncio externo no es válido',
      );
    }

    let roof: DwellingProps['roof'];
    try {
      roof = normalizeRoof(input.roof);
    } catch (error) {
      throw new InvalidDwellingDataError(
        error instanceof Error ? error.message : 'Los datos del techo no son válidos',
      );
    }

    if (input.details.some((detail) =>
      typeof detail.place !== 'string' ||
      typeof detail.amount !== 'number' ||
      !Number.isFinite(detail.amount)
    )) {
      throw new InvalidDwellingDataError('Los detalles del anuncio no son válidos');
    }

    const price = input.listingType === 'permuta' || input.price == null
      ? undefined
      : input.price;
    const currency =
      input.listingType === 'permuta' || (source !== 'M’Bohio' && price == null)
        ? undefined
        : input.currency?.trim().toUpperCase();

    return new Dwelling({
      location: { ...input.location },
      contact: contacts[0]!,
      contacts,
      details: input.details.map((detail) => ({ ...detail })),
      features: normalizeFeatures(input.features),
      roof,
      listingType: input.listingType,
      user: { ...input.user },
      price,
      currency,
      exchangeRequirements:
        input.listingType === 'venta' ? undefined : input.exchangeRequirements,
      remark: input.remark,
      source,
      link,
      likesCount: 0,
      viewsCount: 0,
      popular: false,
      publicationStatus: input.publicationStatus,
      publicationSource: input.publicationSource,
      activatedAt: input.activatedAt,
      activeUntil: input.activeUntil,
      addonPrice: input.addonPrice,
      addonCurrency: input.addonCurrency,
    });
  }

  static applyUpdate(
    current: DwellingListingProps,
    input: DwellingUpdateInput,
  ): Record<string, unknown> {
    const source = input.source ?? current.source as DwellingSource;
    if (!SOURCES.has(source)) {
      throw new InvalidDwellingDataError('La fuente del anuncio no es válida');
    }

    const update: Record<string, unknown> = {};
    if (input.location !== undefined) update.location = { ...input.location };
    if (input.remark !== undefined) update.remark = input.remark;
    if (input.price !== undefined) update.price = input.price;
    if (input.currency !== undefined) {
      update.currency = input.currency?.trim().toUpperCase() ?? null;
    }
    if (input.listingType !== undefined) {
      update.listingType = input.listingType;
    }
    if (input.exchangeRequirements !== undefined) {
      update.exchangeRequirements = input.listingType === 'venta'
        ? null
        : input.exchangeRequirements;
    } else if (input.listingType === 'venta') {
      update.exchangeRequirements = null;
    }

    if (
      input.contacts !== undefined ||
      input.contact !== undefined ||
      input.source !== undefined
    ) {
      const sourceContacts = input.contacts !== undefined
        ? input.contacts
        : input.contact
          ? [input.contact]
          : current.contacts.length > 0
            ? current.contacts
            : [current.contact];
      const contacts = normalizeContacts(sourceContacts, source);
      update.contact = contacts[0];
      update.contacts = contacts;
    }

    if (input.details !== undefined) {
      if (input.details.some((detail) =>
        typeof detail.place !== 'string' ||
        typeof detail.amount !== 'number' ||
        !Number.isFinite(detail.amount)
      )) {
        throw new InvalidDwellingDataError(
          'Los detalles del anuncio no son válidos',
        );
      }
      update.details = input.details.map((detail) => {
        const externalId = detail.external_id ?? detail.public_id;
        const { public_id: _publicId, ...rest } = detail;
        return {
          ...rest,
          ...(typeof externalId === 'string' ? { external_id: externalId } : {}),
        };
      });
    }

    if (input.features !== undefined) {
      update.features = { ...current.features, ...input.features };
    }

    if (input.roof !== undefined) {
      try {
        update.roof = normalizeRoof(input.roof);
      } catch (error) {
        throw new InvalidDwellingDataError(
          error instanceof Error
            ? error.message
            : 'Los datos del techo no son válidos',
        );
      }
    }

    if (input.source !== undefined || input.link !== undefined) {
      const link = source === 'M’Bohio'
        ? ''
        : (input.link ?? current.link).trim();
      if (source !== 'M’Bohio' && !isHttpUrl(link)) {
        throw new InvalidDwellingDataError(
          'El enlace del anuncio externo no es válido',
        );
      }
      update.source = source;
      update.link = link;
    }

    return update;
  }

  attachImages(images: DwellingImage[]): void {
    let imageIndex = 0;
    this.props.details = this.props.details.map((detail) => {
      if (detail.url || imageIndex >= images.length) {
        return detail;
      }

      const image = images[imageIndex++]!;
      return { ...detail, url: image.url, external_id: image.publicId };
    });

    if (imageIndex !== images.length) {
      throw new InvalidDwellingDataError(
        'Cada imagen debe corresponder a un detalle del anuncio',
      );
    }
  }

  toPrimitives(): DwellingProps {
    return {
      ...this.props,
      location: { ...this.props.location },
      contact: { ...this.props.contact },
      contacts: this.props.contacts.map((contact) => ({
        ...contact,
        phones: contact.phones ? [...contact.phones] : undefined,
      })),
      details: this.props.details.map((detail) => ({ ...detail })),
      features: { ...this.props.features },
      roof: {
        composition: this.props.roof.composition,
        sections: this.props.roof.sections.map((section) => ({
          ...section,
          places: [...section.places],
        })),
      },
      user: { ...this.props.user },
    };
  }
}

function normalizeContacts(
  input: DwellingContact[],
  source: DwellingSource,
): DwellingContact[] {
  const contacts = input
    .map((contact) => {
      const phones = [contact.phone ?? '', ...(contact.phones ?? [])]
        .map((phone) => phone.trim())
        .filter((phone, index, list) => Boolean(phone) && list.indexOf(phone) === index);
      return {
        name: contact.name.trim(),
        ...(phones[0] ? { phone: phones[0] } : {}),
        phones,
      };
    })
    .filter((contact) => contact.name);

  if (contacts.length === 0) {
    throw new InvalidDwellingDataError('Al menos un contacto es obligatorio');
  }
  if (
    source === 'M’Bohio' &&
    contacts.some((contact) => contact.phones?.length === 0)
  ) {
    throw new InvalidDwellingDataError(
      'Cada contacto debe tener al menos un teléfono para anuncios de M’Bohio',
    );
  }
  return contacts;
}

function normalizeRoof(input: DwellingCreationInput['roof']): DwellingProps['roof'] {
  const sections = input.sections.map((section) => ({
    materialCode: section.materialCode.trim().toUpperCase(),
    conditionCode: section.conditionCode.trim().toUpperCase(),
    places: [...new Set(section.places.map((place) => place.trim()).filter(Boolean))],
  }));
  if (sections.length === 0) {
    throw new Error('Debe especificar al menos una sección del techo');
  }
  if (sections.some((section) => !section.materialCode || !section.conditionCode)) {
    throw new Error('El material y estado del techo son obligatorios');
  }
  if (input.composition === 'COMPLETE') {
    if (sections.length !== 1 || sections[0]!.places.length > 0) {
      throw new Error('Un techo completo debe tener una sola clasificación');
    }
  } else {
    const places = sections.flatMap((section) =>
      section.places.map((place) => place.toLocaleLowerCase('es')),
    );
    if (
      sections.length < 2 ||
      sections.some((section) => section.places.length === 0) ||
      new Set(sections.map((section) => section.materialCode)).size < 2 ||
      new Set(places).size !== places.length
    ) {
      throw new Error('La composición mixta del techo no es válida');
    }
  }
  return { composition: input.composition, sections };
}

function normalizeFeatures(
  input: Record<string, unknown>,
): Record<string, unknown> {
  return {
    category: input.category ?? 'casa',
    floor: input.floor,
    cesspool: input.cesspool ?? false,
    ...(input.meter === undefined ? {} : { meter: input.meter }),
    telephone: input.telephone ?? false,
    internet: input.internet ?? false,
  };
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
