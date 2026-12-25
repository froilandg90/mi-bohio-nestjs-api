import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetUserProfileUseCase } from '../../../../application/use-cases/get-user-profile.use-case.js';
import { GetUserSubscriptionUseCase } from '../../../../application/use-cases/get-user-subscription.use-case.js';
import { UpdateUserProfileUseCase } from '../../../../application/use-cases/update-user-profile.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { UserProfileHttpDto } from './dto/user-profile.http-dto.js';
import { UserSubscriptionHttpDto } from './dto/user-subscription.http-dto.js';
import {
  userProfileUpdateSchema,
  type UserProfileUpdateDto,
} from './dto/user-profile-update.schema.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly getUserProfile: GetUserProfileUseCase,
    private readonly getUserSubscription: GetUserSubscriptionUseCase,
    private readonly updateUserProfile: UpdateUserProfileUseCase,
  ) {}

  @Get('profile')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Obtener el perfil del usuario autenticado' })
  @ApiOkResponse({ type: UserProfileHttpDto })
  @ApiUnauthorizedResponse({
    description: 'Token ausente, inválido o correo sin verificar.',
  })
  getProfile(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserProfileHttpDto> {
    return this.getUserProfile.execute(user.id);
  }

  @Patch('profile')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Actualizar el perfil del usuario autenticado' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        surname: { type: 'string' },
        phone: { type: 'string' },
        address: { type: 'string' },
      },
    },
  })
  @ApiOkResponse({ type: UserProfileHttpDto })
  @ApiBadRequestResponse({ description: 'El cuerpo contiene valores inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  patchProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(userProfileUpdateSchema))
    body: UserProfileUpdateDto,
  ): Promise<UserProfileHttpDto> {
    return this.updateUserProfile.execute(user.id, body);
  }

  @Get('subscription')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Obtener la suscripción del usuario autenticado' })
  @ApiOkResponse({ type: UserSubscriptionHttpDto })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido.',
  })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  getSubscription(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserSubscriptionHttpDto> {
    return this.getUserSubscription.execute(user.id);
  }
}
