import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseHttpDto {
  @ApiProperty()
  access_token!: string;

  @ApiProperty({ example: '66f000000000000000000001' })
  id!: string;

  @ApiProperty({ example: 'Froilán' })
  user_name!: string;

  @ApiProperty()
  verified!: boolean;
}

export class RegisterResponseHttpDto {
  @ApiProperty({ example: '66f000000000000000000001' })
  id!: string;

  @ApiProperty({ example: 'persona@ejemplo.com' })
  email!: string;

  @ApiProperty()
  access_token!: string;

  @ApiProperty({ example: false })
  verified!: false;

  @ApiProperty({
    example:
      'Usuario registrado. Revisa tu correo electrónico para verificar tu cuenta.',
  })
  message!: string;
}

export class VerificationStatusHttpDto {
  @ApiProperty()
  verified!: boolean;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  otpExpiresAt!: string | null;
}

export class VerificationResendHttpDto {
  @ApiProperty({ example: 'Código de verificación reenviado' })
  message!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: string;
}

export class VerificationResultHttpDto {
  @ApiProperty({ example: 'Cuenta verificada exitosamente' })
  message!: string;

  @ApiProperty({ example: '66f000000000000000000001' })
  id!: string;

  @ApiProperty()
  access_token!: string;

  @ApiProperty({ example: true })
  verified!: true;
}
