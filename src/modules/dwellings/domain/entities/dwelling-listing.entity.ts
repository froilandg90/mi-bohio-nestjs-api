export interface DwellingListingContact {
  name: string;
  phone?: string;
  phones?: string[];
}

export interface DwellingListingDetail {
  place: string;
  amount?: number;
  url?: string | null;
  external_id?: string;
  public_id?: string;
  [key: string]: unknown;
}

export interface DwellingListingProps {
  id: string;
  location: Record<string, unknown>;
  contact: DwellingListingContact;
  contacts: DwellingListingContact[];
  details: DwellingListingDetail[];
  features: Record<string, unknown>;
  listingType: string;
  user: Record<string, unknown>;
  price?: number;
  exchangeRequirements?: string;
  remark?: string;
  likesCount: number;
  popular: boolean;
  createdAt?: Date;
  currency?: string;
  publicationStatus: string;
  publicationSource?: string;
  activatedAt?: Date;
  activeUntil?: Date;
  addonPrice?: number;
  addonCurrency?: string;
  source: string;
  link: string;
  viewsCount: number;
  roof?: Record<string, unknown>;
  expirationNoticeSentAt?: Date;
}

export class DwellingListing {
  private constructor(private readonly props: DwellingListingProps) {}

  static reconstitute(props: DwellingListingProps): DwellingListing {
    const source = props.source;
    const contacts = normalizeContacts(
      props.contacts.length > 0 ? props.contacts : [props.contact],
      source,
    );

    return new DwellingListing({
      ...props,
      contact: contacts[0]!,
      contacts,
      currency:
        props.currency ??
        (props.listingType === 'permuta' ? undefined : 'CUP'),
    });
  }

  toPrimitives(): DwellingListingProps {
    return {
      ...this.props,
      details: this.props.details.map((detail) => {
        const { external_id, ...rest } = detail;
        return {
          ...rest,
          public_id: detail.public_id ?? external_id,
        };
      }),
    };
  }

  isPublished(referenceDate = new Date()): boolean {
    return (
      this.props.publicationStatus === 'ACTIVE' &&
      (!this.props.activeUntil ||
        this.props.activeUntil.getTime() >= referenceDate.getTime())
    );
  }

  isOwnedBy(email: string): boolean {
    return this.props.user.email === email;
  }
}

function normalizeContacts(
  contacts: DwellingListingContact[],
  source: string,
): DwellingListingContact[] {
  const normalized = contacts
    .map((contact) => {
      const phones = [contact.phone ?? '', ...(contact.phones ?? [])]
        .map((phone) => phone.trim())
        .filter((phone, index, values) => Boolean(phone) && values.indexOf(phone) === index);

      return {
        name: contact.name.trim(),
        phone: phones[0],
        phones,
      };
    })
    .filter((contact) => contact.name);

  if (normalized.length === 0) {
    throw new Error('Al menos un contacto es obligatorio');
  }

  if (
    source === 'M’Bohio' &&
    normalized.some((contact) => contact.phones?.length === 0)
  ) {
    throw new Error(
      'Cada contacto debe tener al menos un teléfono para anuncios de M’Bohio',
    );
  }

  return normalized;
}
