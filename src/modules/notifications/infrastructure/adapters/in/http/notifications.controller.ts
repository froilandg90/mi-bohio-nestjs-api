import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetNotificationDeliveriesUseCase } from '../../../../application/use-cases/get-notification-deliveries.use-case.js';
import { GetSearchPreferencesUseCase } from '../../../../application/use-cases/get-search-preferences.use-case.js';
import type { AuthenticatedUser } from '../../../../../auth/domain/value-objects/authenticated-user.vo.js';
import { CurrentUser } from '../../../../../../shared/infrastructure/http/decorators/current-user.decorator.js';
import { NotificationRecordListHttpDto } from './dto/notification-list.http-dto.js';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly getNotificationDeliveries: GetNotificationDeliveriesUseCase,
    private readonly getSearchPreferencesUseCase: GetSearchPreferencesUseCase,
  ) {}

  @Get('deliveries')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Listar entregas de notificaciones del usuario' })
  @ApiOkResponse({ type: NotificationRecordListHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  getDeliveries(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationRecordListHttpDto> {
    return this.getNotificationDeliveries.execute(user.id);
  }

  @Get('search-preferences')
  @ApiBearerAuth('BearerAuth')
  @ApiOperation({ summary: 'Listar preferencias de búsqueda del usuario' })
  @ApiOkResponse({ type: NotificationRecordListHttpDto })
  @ApiUnauthorizedResponse({ description: 'Token ausente o inválido.' })
  @ApiForbiddenResponse({
    description: 'El correo electrónico del usuario no está verificado.',
  })
  getSearchPreferences(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationRecordListHttpDto> {
    return this.getSearchPreferencesUseCase.execute(user.id);
  }
}
