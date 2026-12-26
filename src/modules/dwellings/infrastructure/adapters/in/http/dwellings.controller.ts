import {
  applyDecorators,
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ListMyDwellingsUseCase } from '../../../../application/use-cases/list-my-dwellings.use-case.js';
import { ListPublicDwellingsUseCase } from '../../../../application/use-cases/list-public-dwellings.use-case.js';
import { GetDwellingPublicationEligibilityUseCase } from '../../../../application/use-cases/get-dwelling-publication-eligibility.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import {
  dwellingListQuerySchema,
  type DwellingListQueryDto,
} from './dto/dwelling-list-query.schema.js';
import { DwellingListHttpDto } from './dto/dwelling-list.http-dto.js';
import { DwellingPublicationEligibilityHttpDto } from './dto/dwelling-publication-eligibility.http-dto.js';

@ApiTags('dwellings')
@Controller('dwellings')
export class DwellingsController {
  constructor(
    private readonly listMyDwellings: ListMyDwellingsUseCase,
    private readonly listPublicDwellings: ListPublicDwellingsUseCase,
    private readonly getPublicationEligibility: GetDwellingPublicationEligibilityUseCase,
  ) {}

  @Public()
  @Get('list')
  @ApiOperation({ summary: 'Listar anuncios públicos con filtros' })
  @ApiDwellingListFilters()
  @ApiOkResponse({ type: DwellingListHttpDto })
  async list(
    @Query(new ZodValidationPipe(dwellingListQuerySchema))
    query: DwellingListQueryDto,
  ): Promise<DwellingListHttpDto> {
    const page = await this.listPublicDwellings.execute(query);
    return {
      data: page.data.map((dwelling) => dwelling.toPrimitives()),
      total: page.total,
      totalPages: page.totalPages,
      currentPage: page.currentPage,
    };
  }

  @Get('my-dwellings')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Listar los anuncios del usuario autenticado' })
  @ApiDwellingListFilters()
  @ApiOkResponse({ type: DwellingListHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  async listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(dwellingListQuerySchema))
    query: DwellingListQueryDto,
  ): Promise<DwellingListHttpDto> {
    const page = await this.listMyDwellings.execute(user.email, query);
    return {
      data: page.data.map((dwelling) => dwelling.toPrimitives()),
      total: page.total,
      totalPages: page.totalPages,
      currentPage: page.currentPage,
    };
  }

  @Get('publication-eligibility')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({
    summary: 'Consultar la cobertura para publicar un anuncio',
  })
  @ApiOkResponse({ type: DwellingPublicationEligibilityHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  async publicationEligibility(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DwellingPublicationEligibilityHttpDto> {
    const eligibility = await this.getPublicationEligibility.execute(user.id);
    return {
      covered: eligibility.covered,
      reason: eligibility.reason,
      included: eligibility.included,
      unlimited: eligibility.unlimited,
      addonPrice: eligibility.addonPrice,
      addonCurrency: eligibility.addonCurrency,
    };
  }
}

function ApiDwellingListFilters() {
  return applyDecorators(
    ApiQuery({ name: 'page', required: false, type: Number, example: 1 }),
    ApiQuery({ name: 'limit', required: false, type: Number, example: 3 }),
    ApiQuery({ name: 'popular', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'recent', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'search', required: false, type: String }),
    ApiQuery({
      name: 'listingType',
      required: false,
      enum: ['venta', 'permuta', 'ambas'],
    }),
    ApiQuery({ name: 'price', required: false, type: Number }),
    ApiQuery({ name: 'currency', required: false, type: String }),
    ApiQuery({ name: 'provinces', required: false, type: String }),
    ApiQuery({ name: 'floor', required: false, type: Number }),
    ApiQuery({ name: 'amountBedRoom', required: false, type: Number }),
    ApiQuery({ name: 'garage', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'telephone', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'internet', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'cesspool', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'yard', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'voltage', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'porch', required: false, enum: ['true', 'false'] }),
    ApiQuery({ name: 'categories', required: false, type: String }),
  );
}
