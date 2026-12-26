import type { Dwelling } from '../../../../../domain/entities/dwelling.entity.js';

export class DwellingWritePersistenceMapper {
  static toPersistence(dwelling: Dwelling): Record<string, unknown> {
    const props = dwelling.toPrimitives();
    return {
      location: props.location,
      contact: props.contact,
      contacts: props.contacts,
      details: props.details,
      features: props.features,
      roof: props.roof,
      listingType: props.listingType,
      user: props.user,
      price: props.price ?? null,
      currency: props.currency ?? null,
      exchangeRequirements: props.exchangeRequirements,
      remark: props.remark,
      likesCount: props.likesCount,
      viewsCount: props.viewsCount,
      popular: props.popular,
      publicationStatus: props.publicationStatus,
      publicationSource: props.publicationSource,
      activatedAt: props.activatedAt ?? null,
      activeUntil: props.activeUntil ?? null,
      addonPrice: props.addonPrice ?? null,
      addonCurrency: props.addonCurrency ?? null,
      source: props.source,
      link: props.link,
    };
  }
}
