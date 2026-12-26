import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { GetVerificationStatusUseCase } from '../../../../application/use-cases/get-verification-status.use-case.js';
import { LoginUserUseCase } from '../../../../application/use-cases/login-user.use-case.js';
import { RegisterUserUseCase } from '../../../../application/use-cases/register-user.use-case.js';
import { ResendVerificationOtpUseCase } from '../../../../application/use-cases/resend-verification-otp.use-case.js';
import type { AuthenticatedUser } from '../../../../domain/value-objects/authenticated-user.vo.js';
import { AllowUnverified } from '../../../../../../shared/infrastructure/http/decorators/allow-unverified.decorator.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import {
  LoginResponseHttpDto,
  RegisterResponseHttpDto,
  VerificationResendHttpDto,
  VerificationStatusHttpDto,
} from './dto/auth.http-dto.js';

const loginSchema = z.object({
  email: z.email({ error: 'El correo electrónico no es válido' }),
  password: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(1, 'La contraseña es obligatoria'),
});

const registerSchema = z.object({
  email: z.email({ error: 'El correo electrónico no es válido' }),
  // Do not trim: whitespace is part of the password contract.
  password: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(5, 'La contraseña debe tener al menos 5 caracteres'),
  isActive: z.boolean().optional(),
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUser: LoginUserUseCase,
    private readonly registerUser: RegisterUserUseCase,
    private readonly getVerificationStatus: GetVerificationStatusUseCase,
    private readonly resendVerificationOtp: ResendVerificationOtpUseCase,
  ) {}

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 1 },
      },
    },
  })
  @ApiOkResponse({ type: LoginResponseHttpDto })
  @ApiUnauthorizedResponse({ description: 'Credenciales no válidas.' })
  @Post('login')
  login(
    @Body(new ZodValidationPipe(loginSchema))
    body: z.infer<typeof loginSchema>,
  ): Promise<LoginResponseHttpDto> {
    return this.loginUser.execute(body);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar una cuenta sin verificar' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 5 },
        isActive: { type: 'boolean' },
      },
    },
  })
  @ApiCreatedResponse({ type: RegisterResponseHttpDto })
  @Post('register')
  register(
    @Body(new ZodValidationPipe(registerSchema))
    body: z.infer<typeof registerSchema>,
  ): Promise<RegisterResponseHttpDto> {
    return this.registerUser.execute(body);
  }

  @AllowUnverified()
  @Get('verification')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Consultar el estado de verificación del correo' })
  @ApiOkResponse({ type: VerificationStatusHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  async verification(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VerificationStatusHttpDto> {
    const status = await this.getVerificationStatus.execute(user.id);
    return {
      verified: status.verified,
      otpExpiresAt: status.otpExpiresAt?.toISOString() ?? null,
    };
  }

  @AllowUnverified()
  @Post('verification-otp')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Reenviar el código de verificación por correo' })
  @ApiCreatedResponse({ type: VerificationResendHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  async resendVerificationCode(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VerificationResendHttpDto> {
    const result = await this.resendVerificationOtp.execute(user.id);
    return {
      message: result.message,
      expiresAt: result.expiresAt.toISOString(),
    };
  }

}
