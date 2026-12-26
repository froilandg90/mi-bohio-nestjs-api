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
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { ValidateVerificationOtpUseCase } from '../../../../application/use-cases/validate-verification-otp.use-case.js';
import { Public } from '../../../../../../shared/infrastructure/http/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../../../../shared/infrastructure/http/pipes/zod-validation.pipe.js';
import { VerificationResultHttpDto } from './dto/auth.http-dto.js';

const validateOtpSchema = z.object({
  userId: z
    .string({ error: 'Identificador no válido' })
    .regex(/^[a-f\d]{24}$/i, 'Identificador no válido'),
  otp: z
    .string({ error: 'El código de verificación es obligatorio' })
    .length(6, 'El código debe tener 6 dígitos'),
});

@ApiTags('users')
@Controller('users')
export class UsersVerificationController {
  constructor(
    private readonly validateVerificationOtp: ValidateVerificationOtpUseCase,
  ) {}

  @Public()
  @Post('validate-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Validar el código de verificación del correo' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['userId', 'otp'],
      properties: {
        userId: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' },
        otp: { type: 'string', minLength: 6, maxLength: 6 },
      },
    },
  })
  @ApiOkResponse({ type: VerificationResultHttpDto })
  @ApiBadRequestResponse({ description: 'Código inválido o expirado.' })
  @ApiNotFoundResponse({ description: 'Código de verificación no encontrado.' })
  validateOtp(
    @Body(new ZodValidationPipe(validateOtpSchema))
    body: z.infer<typeof validateOtpSchema>,
  ): Promise<VerificationResultHttpDto> {
    return this.validateVerificationOtp.execute(body);
  }
}
