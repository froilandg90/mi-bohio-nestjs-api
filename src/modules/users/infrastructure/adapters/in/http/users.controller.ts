import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetUserProfileUseCase } from '../../../../application/use-cases/get-user-profile.use-case.js';
import { GetUserSubscriptionUseCase } from '../../../../application/use-cases/get-user-subscription.use-case.js';
import { RegisterUserFcmTokenUseCase } from '../../../../application/use-cases/register-user-fcm-token.use-case.js';
import { RemoveUserFcmTokenUseCase } from '../../../../application/use-cases/remove-user-fcm-token.use-case.js';
import { UpdateUserProfileUseCase } from '../../../../application/use-cases/update-user-profile.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { UserProfileHttpDto } from './dto/user-profile.http-dto.js';
import { UserSubscriptionHttpDto } from './dto/user-subscription.http-dto.js';
import {
  userProfileUpdateSchema,
  type UserProfileUpdateDto,
} from './dto/user-profile-update.schema.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import { z } from 'zod';

const fcmTokenSchema = z.object({
  token: z
    .string({ error: 'El token de notificaciones es obligatorio' })
    .min(1, 'El token de notificaciones es obligatorio'),
});

const verifyRedirectQuerySchema = z.object({
  userId: z.string().optional(),
  otp: z.string().optional(),
});

const changePasswordRedirectQuerySchema = z.object({
  userId: z.string().optional(),
  token: z.string().optional(),
});

interface UserMessageHttpDto {
  message: string;
}

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly getUserProfile: GetUserProfileUseCase,
    private readonly getUserSubscription: GetUserSubscriptionUseCase,
    private readonly updateUserProfile: UpdateUserProfileUseCase,
    private readonly registerUserFcmToken: RegisterUserFcmTokenUseCase,
    private readonly removeUserFcmToken: RemoveUserFcmTokenUseCase,
  ) {}

  @Get('verify-redirect')
  @Public()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiProduces('text/html')
  @ApiOperation({ summary: 'Abrir la aplicación para verificar el correo' })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'otp', required: false, type: String })
  @ApiOkResponse({ schema: { type: 'string' } })
  verifyRedirect(
    @Query(new ZodValidationPipe(verifyRedirectQuerySchema))
    query: z.infer<typeof verifyRedirectQuerySchema>,
  ): string {
    const deepLink =
      `org.mibohio.app://verify/${encodeURIComponent(query.userId ?? 'undefined')}` +
      `/code/${encodeURIComponent(query.otp ?? 'undefined')}`;
    return createRedirectHtml(deepLink);
  }

  @Get('change-password-redirect')
  @Public()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiProduces('text/html')
  @ApiOperation({ summary: 'Abrir la aplicación para cambiar la contraseña' })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'token', required: false, type: String })
  @ApiOkResponse({ schema: { type: 'string' } })
  changePasswordRedirect(
    @Query(new ZodValidationPipe(changePasswordRedirectQuerySchema))
    query: z.infer<typeof changePasswordRedirectQuerySchema>,
  ): string {
    const deepLink =
      `org.mibohio.app://change_password?userId=${encodeURIComponent(query.userId ?? 'undefined')}` +
      `&token=${encodeURIComponent(query.token ?? 'undefined')}`;
    return createRedirectHtml(deepLink);
  }

  @Post('fcm-token')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Registrar un token de notificaciones FCM' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: { token: { type: 'string', minLength: 1 } },
    },
  })
  @ApiOkResponse({
    schema: { example: { message: 'FCM token registrado exitosamente' } },
  })
  @ApiBadRequestResponse({ description: 'El token de notificaciones es obligatorio.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El correo electrónico no está verificado.' })
  registerFcmToken(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(fcmTokenSchema))
    body: z.infer<typeof fcmTokenSchema>,
  ): Promise<UserMessageHttpDto> {
    return this.registerUserFcmToken
      .execute(user.id, body.token)
      .then(() => ({ message: 'FCM token registrado exitosamente' }));
  }

  @Delete('fcm-token')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Eliminar un token de notificaciones FCM' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: { token: { type: 'string', minLength: 1 } },
    },
  })
  @ApiOkResponse({
    schema: { example: { message: 'FCM token removido exitosamente' } },
  })
  @ApiBadRequestResponse({ description: 'El token de notificaciones es obligatorio.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El correo electrónico no está verificado.' })
  removeFcmToken(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(fcmTokenSchema))
    body: z.infer<typeof fcmTokenSchema>,
  ): Promise<UserMessageHttpDto> {
    return this.removeUserFcmToken
      .execute(user.id, body.token)
      .then(() => ({ message: 'FCM token removido exitosamente' }));
  }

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

function createRedirectHtml(deepLink: string): string {
  const escaped = deepLink.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const javascriptLink = JSON.stringify(deepLink);
  return (
    '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">' +
    '<title>Abriendo MiBohío...</title>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '</head><body><p>Abriendo MiBohío...</p>' +
    `<a href="${escaped}">Abrir la aplicación</a>` +
    `<script>window.location.href=${javascriptLink};` +
    `setTimeout(function(){window.location.href=${javascriptLink}},1500)</script>` +
    '</body></html>'
  );
}
