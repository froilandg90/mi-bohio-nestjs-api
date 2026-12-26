import {
  BadRequestException,
  applyDecorators,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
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
import { GetDwellingDetailUseCase } from '../../../../application/use-cases/get-dwelling-detail.use-case.js';
import { GetDwellingLikeUseCase } from '../../../../application/use-cases/get-dwelling-like.use-case.js';
import { ToggleDwellingLikeUseCase } from '../../../../application/use-cases/toggle-dwelling-like.use-case.js';
import { CreateDwellingUseCase } from '../../../../application/use-cases/create-dwelling.use-case.js';
import { CreateDwellingReportUseCase } from '../../../../application/use-cases/create-dwelling-report.use-case.js';
import { UpdateDwellingUseCase } from '../../../../application/use-cases/update-dwelling.use-case.js';
import { DeleteDwellingUseCase } from '../../../../application/use-cases/delete-dwelling.use-case.js';
import { ActivateDwellingUseCase } from '../../../../application/use-cases/activate-dwelling.use-case.js';
import { DeactivateDwellingUseCase } from '../../../../application/use-cases/deactivate-dwelling.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { OptionalAuth } from '../../../../../../shared/infrastructure/http/decorators/optional-auth.decorator.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import { z } from 'zod';
import {
  createDwellingSchema,
  parseDwellingImageFiles,
  parseDwellingMultipartFields,
} from './dto/create-dwelling.schema.js';
import {
  dwellingListQuerySchema,
  type DwellingListQueryDto,
} from './dto/dwelling-list-query.schema.js';
import {
  DwellingListHttpDto,
  DwellingListItemHttpDto,
} from './dto/dwelling-list.http-dto.js';
import { DwellingPublicationEligibilityHttpDto } from './dto/dwelling-publication-eligibility.http-dto.js';
import { updateDwellingSchema } from './dto/update-dwelling.schema.js';
import { createDwellingReportSchema } from './dto/create-dwelling-report.schema.js';
import {
  DeleteDwellingHttpDto,
  DwellingReportHttpDto,
} from './dto/dwelling-report.http-dto.js';

const dwellingIdSchema = z.string().regex(/^[\da-f]{24}$/i, 'Identificador de anuncio no válido');
const imageUploadLimits = {
  limits: {
    files: 5,
    fileSize: 5 * 1024 * 1024,
    fields: 100,
    fieldSize: 64 * 1024,
  },
};

@ApiTags('dwellings')
@Controller('dwellings')
export class DwellingsController {
  constructor(
    private readonly listMyDwellings: ListMyDwellingsUseCase,
    private readonly listPublicDwellings: ListPublicDwellingsUseCase,
    private readonly getPublicationEligibility: GetDwellingPublicationEligibilityUseCase,
    private readonly getDwellingDetail: GetDwellingDetailUseCase,
    private readonly getDwellingLike: GetDwellingLikeUseCase,
    private readonly toggleDwellingLike: ToggleDwellingLikeUseCase,
    private readonly createDwelling: CreateDwellingUseCase,
    private readonly createDwellingReport: CreateDwellingReportUseCase,
    private readonly updateDwelling: UpdateDwellingUseCase,
    private readonly deleteDwelling: DeleteDwellingUseCase,
    private readonly activateDwelling: ActivateDwellingUseCase,
    private readonly deactivateDwelling: DeactivateDwellingUseCase,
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

  @Post('create')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Crear un anuncio de vivienda' })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      oneOf: [
        { type: 'object', additionalProperties: true },
        {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              items: { type: 'string', format: 'binary' },
            },
          },
          additionalProperties: { type: 'string' },
        },
      ],
    },
  })
  @ApiCreatedResponse({ type: DwellingListItemHttpDto })
  @ApiBadRequestResponse({ description: 'Los datos del anuncio no son válidos.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  @UseInterceptors(FilesInterceptor('files', 5, imageUploadLimits))
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Headers('content-type') contentType: string | undefined,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() uploadedFiles: unknown,
  ): Promise<DwellingListItemHttpDto> {
    const raw = contentType?.includes('multipart/form-data')
      ? parseDwellingMultipartFields(body)
      : body;
    const parsed = createDwellingSchema.safeParse(raw);
    if (!parsed.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: parsed.error.issues.map((issue) => issue.message),
        error: 'Bad Request',
      });
    }

    let images: ReturnType<typeof parseDwellingImageFiles>;
    try {
      images = parseDwellingImageFiles(uploadedFiles);
    } catch (error) {
      throw new BadRequestException({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Imagen no válida',
        error: 'Bad Request',
      });
    }

    const dwelling = await this.createDwelling.execute({
      ...parsed.data,
      userId: user.id,
      images,
    });
    return dwelling.toPrimitives() as DwellingListItemHttpDto;
  }

  @Post(':id/report')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Reportar un anuncio' })
  @ApiCreatedResponse({ type: DwellingReportHttpDto })
  @ApiBadRequestResponse({ description: 'La razón o descripción no es válida.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  async report(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @Body() body: Record<string, unknown>,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DwellingReportHttpDto> {
    const parsed = createDwellingReportSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: parsed.error.issues.map((issue) => issue.message),
        error: 'Bad Request',
      });
    }

    const report = await this.createDwellingReport.execute({
      dwellingId,
      reporter: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      ...parsed.data,
    });
    return report.toPrimitives() as DwellingReportHttpDto;
  }

  @Patch(':id')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Editar un anuncio propio' })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      oneOf: [
        { type: 'object', additionalProperties: true },
        {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              items: { type: 'string', format: 'binary' },
            },
          },
          additionalProperties: { type: 'string' },
        },
      ],
    },
  })
  @ApiOkResponse({ type: DwellingListItemHttpDto })
  @ApiBadRequestResponse({ description: 'Los datos del anuncio no son válidos.' })
  @ApiForbiddenResponse({ description: 'No tienes permiso para modificar este anuncio.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @UseInterceptors(FilesInterceptor('files', 5, imageUploadLimits))
  async update(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('content-type') contentType: string | undefined,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() uploadedFiles: unknown,
  ): Promise<DwellingListItemHttpDto> {
    const raw = contentType?.includes('multipart/form-data')
      ? parseDwellingMultipartFields(body)
      : body;
    const parsed = updateDwellingSchema.safeParse(raw);
    if (!parsed.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: parsed.error.issues.map((issue) => issue.message),
        error: 'Bad Request',
      });
    }

    let images: ReturnType<typeof parseDwellingImageFiles>;
    try {
      images = parseDwellingImageFiles(uploadedFiles);
    } catch (error) {
      throw new BadRequestException({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Imagen no válida',
        error: 'Bad Request',
      });
    }

    const dwelling = await this.updateDwelling.execute({
      dwellingId,
      userId: user.id,
      changes: parsed.data,
      images,
    });
    return dwelling.toPrimitives() as DwellingListItemHttpDto;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Eliminar un anuncio propio' })
  @ApiOkResponse({ type: DeleteDwellingHttpDto })
  @ApiForbiddenResponse({ description: 'No tienes permiso para modificar este anuncio.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  async remove(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DeleteDwellingHttpDto> {
    await this.deleteDwelling.execute({ dwellingId, userId: user.id });
    return { message: 'Vivienda eliminada correctamente' };
  }

  @Patch(':id/activate')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Activar un anuncio propio' })
  @ApiOkResponse({ type: DwellingListItemHttpDto })
  @ApiBadRequestResponse({ description: 'No hay cobertura disponible para activar este anuncio.' })
  @ApiForbiddenResponse({ description: 'No tienes permiso para modificar este anuncio.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  async activate(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DwellingListItemHttpDto> {
    const dwelling = await this.activateDwelling.execute({
      dwellingId,
      userId: user.id,
    });
    return dwelling.toPrimitives() as DwellingListItemHttpDto;
  }

  @Patch(':id/deactivate')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Desactivar un anuncio propio' })
  @ApiOkResponse({ type: DwellingListItemHttpDto })
  @ApiForbiddenResponse({ description: 'No tienes permiso para modificar este anuncio.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  async deactivate(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DwellingListItemHttpDto> {
    const dwelling = await this.deactivateDwelling.execute({
      dwellingId,
      userId: user.id,
    });
    return dwelling.toPrimitives() as DwellingListItemHttpDto;
  }

  @Get(':id/like')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Consultar el estado del like de un anuncio' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['liked', 'likesCount'],
      properties: {
        liked: { type: 'boolean' },
        likesCount: { type: 'integer' },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  getLike(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.getDwellingLike.execute(dwellingId, user.id);
  }

  @Post(':id/like')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Alternar el like de un anuncio' })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      required: ['liked', 'likesCount'],
      properties: {
        liked: { type: 'boolean' },
        likesCount: { type: 'integer' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Identificador de anuncio no válido.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  toggleLike(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.toggleDwellingLike.execute(dwellingId, user.id);
  }

  @Get(':id')
  @OptionalAuth()
  @ApiOperation({ summary: 'Obtener el detalle de un anuncio' })
  @ApiOkResponse({ type: DwellingListItemHttpDto })
  @ApiBadRequestResponse({ description: 'Identificador de anuncio no válido.' })
  @ApiForbiddenResponse({ description: 'No tienes permiso para ver este anuncio.' })
  async detail(
    @Param('id', new ZodValidationPipe(dwellingIdSchema)) dwellingId: string,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<DwellingListItemHttpDto> {
    return await this.getDwellingDetail.execute({
      dwellingId,
      user: user ? { id: user.id, email: user.email } : undefined,
    }) as DwellingListItemHttpDto;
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
