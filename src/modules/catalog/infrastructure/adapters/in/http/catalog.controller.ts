import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ListCatalogLocationsUseCase } from '../../../../application/use-cases/list-catalog-locations.use-case.js';
import { ListCatalogCurrenciesUseCase } from '../../../../application/use-cases/list-catalog-currencies.use-case.js';
import { ListCatalogRoofOptionsUseCase } from '../../../../application/use-cases/list-catalog-roof-options.use-case.js';
import { ListVisibleCatalogPlansUseCase } from '../../../../application/use-cases/list-visible-catalog-plans.use-case.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import {
  catalogLocationListQuerySchema,
  type CatalogLocationListQueryDto,
} from './dto/catalog-location-list-query.schema.js';
import { CatalogLocationListHttpDto } from './dto/catalog-location-list.http-dto.js';
import { CatalogCurrencyListHttpDto } from './dto/catalog-currency-list.http-dto.js';
import { CatalogRoofOptionsHttpDto } from './dto/catalog-roof-options.http-dto.js';
import { CatalogPlanListHttpDto } from './dto/catalog-plan-list.http-dto.js';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly listCatalogCurrencies: ListCatalogCurrenciesUseCase,
    private readonly listCatalogLocations: ListCatalogLocationsUseCase,
    private readonly listCatalogRoofOptions: ListCatalogRoofOptionsUseCase,
    private readonly listVisibleCatalogPlans: ListVisibleCatalogPlansUseCase,
  ) {}

  @Public()
  @Get('currencies')
  @ApiOperation({ summary: 'Listar las monedas del catálogo' })
  @ApiOkResponse({ type: CatalogCurrencyListHttpDto })
  listCurrencies(): Promise<CatalogCurrencyListHttpDto> {
    return this.listCatalogCurrencies.execute();
  }

  @Public()
  @Get('locations')
  @ApiOperation({ summary: 'Listar las provincias y municipios del catálogo' })
  @ApiQuery({ name: 'province', required: false, type: String })
  @ApiQuery({ name: 'town', required: false, type: String })
  @ApiOkResponse({ type: CatalogLocationListHttpDto })
  listLocations(
    @Query(new ZodValidationPipe(catalogLocationListQuerySchema))
    query: CatalogLocationListQueryDto,
  ): Promise<CatalogLocationListHttpDto> {
    return this.listCatalogLocations.execute(query);
  }

  @Public()
  @Get('roof-options')
  @ApiOperation({ summary: 'Listar materiales y condiciones de techos' })
  @ApiOkResponse({ type: CatalogRoofOptionsHttpDto })
  listRoofOptions(): Promise<CatalogRoofOptionsHttpDto> {
    return this.listCatalogRoofOptions.execute();
  }

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'Listar los planes públicos del catálogo' })
  @ApiOkResponse({ type: CatalogPlanListHttpDto })
  listPlans(): Promise<CatalogPlanListHttpDto> {
    return this.listVisibleCatalogPlans.execute();
  }
}
