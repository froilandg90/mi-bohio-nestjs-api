import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ListPublicDwellingsUseCase } from '../../../../application/use-cases/list-public-dwellings.use-case.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import {
  dwellingListQuerySchema,
  type DwellingListQueryDto,
} from './dto/dwelling-list-query.schema.js';
import { DwellingListHttpDto } from './dto/dwelling-list.http-dto.js';

@ApiTags('dwellings')
@Controller('dwellings')
export class DwellingsController {
  constructor(
    private readonly listPublicDwellings: ListPublicDwellingsUseCase,
  ) {}

  @Public()
  @Get('list')
  @ApiOperation({ summary: 'Listar anuncios públicos con filtros' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 3 })
  @ApiQuery({ name: 'popular', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'recent', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'listingType',
    required: false,
    enum: ['venta', 'permuta', 'ambas'],
  })
  @ApiQuery({ name: 'price', required: false, type: Number })
  @ApiQuery({ name: 'currency', required: false, type: String })
  @ApiQuery({ name: 'provinces', required: false, type: String })
  @ApiQuery({ name: 'floor', required: false, type: Number })
  @ApiQuery({ name: 'amountBedRoom', required: false, type: Number })
  @ApiQuery({ name: 'garage', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'telephone', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'internet', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'cesspool', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'yard', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'voltage', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'porch', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'categories', required: false, type: String })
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
}
