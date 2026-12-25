import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  DwellingListingContact,
  DwellingListingDetail,
  DwellingListingProps,
} from '../../../../../domain/entities/dwelling-listing.entity.js';

export class DwellingListItemHttpDto implements DwellingListingProps {
  @ApiProperty({ example: '66f000000000000000000001' })
  id!: string;

  @ApiProperty({ type: Object })
  location!: Record<string, unknown>;

  @ApiProperty({ type: Object })
  contact!: DwellingListingContact;

  @ApiProperty({ type: Object, isArray: true })
  contacts!: DwellingListingContact[];

  @ApiProperty({ type: Object, isArray: true })
  details!: DwellingListingDetail[];

  @ApiProperty({ type: Object })
  features!: Record<string, unknown>;

  @ApiProperty({ example: 'venta' })
  listingType!: string;

  @ApiProperty({ type: Object })
  user!: Record<string, unknown>;

  @ApiPropertyOptional({ example: 25000 })
  price?: number;

  @ApiPropertyOptional({ example: 'Casa en La Habana' })
  remark?: string;

  @ApiProperty({ example: 0 })
  likesCount!: number;

  @ApiProperty({ example: false })
  popular!: boolean;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  createdAt?: Date;

  @ApiPropertyOptional({ example: 'CUP' })
  currency?: string;

  @ApiProperty({ example: 'ACTIVE' })
  publicationStatus!: string;

  @ApiPropertyOptional({ example: 'FREE' })
  publicationSource?: string;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  activatedAt?: Date;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  activeUntil?: Date;

  @ApiPropertyOptional({ example: 100 })
  addonPrice?: number;

  @ApiPropertyOptional({ example: 'CUP' })
  addonCurrency?: string;

  @ApiProperty({ example: 'M’Bohio' })
  source!: string;

  @ApiProperty({ example: '' })
  link!: string;

  @ApiProperty({ example: 0 })
  viewsCount!: number;

  @ApiPropertyOptional({ type: Object })
  roof?: Record<string, unknown>;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  expirationNoticeSentAt?: Date;

  @ApiPropertyOptional({ example: 'Busco permuta por apartamento' })
  exchangeRequirements?: string;
}

export class DwellingListHttpDto {
  @ApiProperty({ type: DwellingListItemHttpDto, isArray: true })
  data!: DwellingListItemHttpDto[];

  @ApiProperty({ example: 12 })
  total!: number;

  @ApiProperty({ example: 4 })
  totalPages!: number;

  @ApiProperty({ example: 1 })
  currentPage!: number;
}
