import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { ChangePasswordUseCase } from '../../../../application/use-cases/change-password.use-case.js';
import { ResetPasswordUseCase } from '../../../../application/use-cases/reset-password.use-case.js';
import type { AuthenticatedUser } from '../../../../domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { OptionalAuth } from '../../../../../../shared/infrastructure/http/decorators/optional-auth.decorator.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';

const resetPasswordSchema = z.object({
  email: z.email({ error: 'El correo electrónico no es válido' }),
});

const changePasswordSchema = z.object({
  userId: z
    .string({ error: 'Identificador de usuario no válido' })
    .regex(/^[a-f\d]{24}$/i, 'Identificador de usuario no válido')
    .optional(),
  token: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string({ error: 'La contraseña nueva es obligatoria' })
    .min(8, 'La contraseña nueva debe tener al menos 8 caracteres'),
});

interface PasswordMessageHttpDto {
  message: string;
}

@ApiTags('users')
@Controller('users')
export class UsersPasswordController {
  constructor(
    private readonly resetPassword: ResetPasswordUseCase,
    private readonly changePassword: ChangePasswordUseCase,
  ) {}

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Enviar un enlace para restablecer la contraseña' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email'],
      properties: { email: { type: 'string', format: 'email' } },
    },
  })
  @ApiOkResponse({ schema: { example: { message: 'Correo de recuperación enviado' } } })
  @ApiBadRequestResponse({ description: 'El correo electrónico no es válido.' })
  @ApiNotFoundResponse({ description: 'Correo no encontrado.' })
  resetPasswordForEmail(
    @Body(new ZodValidationPipe(resetPasswordSchema))
    body: z.infer<typeof resetPasswordSchema>,
  ): Promise<PasswordMessageHttpDto> {
    return this.resetPassword.execute(body.email);
  }

  @OptionalAuth()
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Cambiar la contraseña con sesión o enlace de recuperación',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['newPassword'],
      properties: {
        userId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' },
        token: { type: 'string' },
        currentPassword: { type: 'string' },
        newPassword: { type: 'string', minLength: 8 },
      },
    },
  })
  @ApiOkResponse({
    schema: {
      example: { message: 'Contraseña actualizada exitosamente' },
    },
  })
  @ApiBadRequestResponse({
    description: 'Datos incompletos, contraseña corta o token vencido.',
  })
  @ApiNotFoundResponse({
    description: 'Usuario o token de recuperación no encontrado.',
  })
  @ApiUnauthorizedResponse({
    description: 'La contraseña actual no es correcta.',
  })
  changePasswordForUser(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Body(new ZodValidationPipe(changePasswordSchema))
    body: z.infer<typeof changePasswordSchema>,
  ): Promise<PasswordMessageHttpDto> {
    return this.changePassword.execute(body, user);
  }
}
