import { Controller, Get, Header, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { GetAppVersionPolicyUseCase } from '../../../../application/use-cases/get-app-version-policy.use-case.js';
import type { MobilePlatform } from '../../../../domain/entities/app-version-policy.entity.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { AppVersionPolicyHttpDto } from './dto/app-version-policy.http-dto.js';

const platformQuerySchema = z.object({
  platform: z.enum(['android', 'ios'], {
    error: 'La plataforma debe ser android o ios',
  }),
});

@ApiTags('mobile-app-version')
@Controller('mobile')
export class MobileAppVersionController {
  constructor(
    private readonly getAppVersionPolicy: GetAppVersionPolicyUseCase,
  ) {}

  @Public()
  @Get('app-version')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Obtener la política de versión de la app móvil' })
  @ApiQuery({ name: 'platform', enum: ['android', 'ios'], required: true })
  @ApiOkResponse({ type: AppVersionPolicyHttpDto })
  @ApiBadRequestResponse({ description: 'Plataforma inválida o ausente.' })
  async getPolicy(
    @Query(new ZodValidationPipe(platformQuerySchema))
    query: z.infer<typeof platformQuerySchema>,
  ): Promise<AppVersionPolicyHttpDto> {
    const requestedPlatform = query.platform;
    const domainPlatform: MobilePlatform =
      requestedPlatform === 'android' ? 'ANDROID' : 'IOS';
    const policy = await this.getAppVersionPolicy.execute(domainPlatform);
    if (!policy || !policy.toPrimitives().enabled) {
      return {
        platform: requestedPlatform,
        enabled: false,
      };
    }

    const props = policy.toPrimitives();
    return {
      platform: requestedPlatform,
      enabled: true,
      latest: props.latest,
      minimumSupported: props.minimumSupported,
      updateUrl: props.updateUrl,
      optionalMessage: props.optionalMessage,
      requiredMessage: props.requiredMessage,
      updatedAt: props.updatedAt?.toISOString(),
    };
  }
}
