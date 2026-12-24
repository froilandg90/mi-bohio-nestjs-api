import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetUserProfileUseCase } from '../../../../application/use-cases/get-user-profile.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { UserProfileHttpDto } from './dto/user-profile.http-dto.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly getUserProfile: GetUserProfileUseCase) {}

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
}
