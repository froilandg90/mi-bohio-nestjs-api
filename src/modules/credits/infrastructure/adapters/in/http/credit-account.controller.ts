import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { GetUserCreditBalanceUseCase } from '../../../../application/use-cases/get-user-credit-balance.use-case.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { CreditAccountBalanceHttpDto } from './dto/credit-account-balance.http-dto.js';

@ApiTags('credits')
@Controller('me')
export class CreditAccountController {
  constructor(
    private readonly getUserCreditBalance: GetUserCreditBalanceUseCase,
  ) {}

  @Get('credit-account')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Consultar el saldo de créditos del usuario' })
  @ApiOkResponse({ type: CreditAccountBalanceHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  async getBalance(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CreditAccountBalanceHttpDto> {
    return {
      balanceCredits: await this.getUserCreditBalance.execute(user.id),
    };
  }
}
