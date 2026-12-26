import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { DeleteUserAccountUseCase } from '../../../../application/use-cases/delete-user-account.use-case.js';
import type { DeleteUserAccountOutput } from '../../../../application/use-cases/delete-user-account.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';

@ApiTags('users')
@Controller('users')
export class UserAccountController {
  constructor(
    private readonly deleteUserAccount: DeleteUserAccountUseCase,
  ) {}

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Eliminar la cuenta y sus datos asociados' })
  @ApiOkResponse({
    schema: { example: { message: 'Cuenta eliminada exitosamente' } },
  })
  @ApiConflictResponse({
    description: 'Usa tus créditos Mi Bohío antes de eliminar la cuenta.',
  })
  @ApiNotFoundResponse({ description: 'Usuario no encontrado.' })
  @ApiUnauthorizedResponse({
    description: 'Token ausente o inválido, o correo no verificado.',
  })
  deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DeleteUserAccountOutput> {
    return this.deleteUserAccount.execute(user.id);
  }
}
