import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ListVisibleCatalogPlansUseCase } from '../../../../application/use-cases/list-visible-catalog-plans.use-case.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { CatalogPlanListHttpDto } from './dto/catalog-plan-list.http-dto.js';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly listVisibleCatalogPlans: ListVisibleCatalogPlansUseCase,
  ) {}

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'Listar los planes públicos del catálogo' })
  @ApiOkResponse({ type: CatalogPlanListHttpDto })
  listPlans(): Promise<CatalogPlanListHttpDto> {
    return this.listVisibleCatalogPlans.execute();
  }
}
