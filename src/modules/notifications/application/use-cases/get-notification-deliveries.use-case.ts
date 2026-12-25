import { Inject, Injectable } from '@nestjs/common';
import { NOTIFICATION_READ_REPOSITORY_PORT } from '../ports/out/notification-read-repository.port.js';
import type { NotificationReadRepositoryPort } from '../ports/out/notification-read-repository.port.js';

@Injectable()
export class GetNotificationDeliveriesUseCase {
  constructor(
    @Inject(NOTIFICATION_READ_REPOSITORY_PORT)
    private readonly repository: NotificationReadRepositoryPort,
  ) {}

  async execute(userId: string): Promise<{
    data: Record<string, unknown>[];
  }> {
    const deliveries = await this.repository.findDeliveriesByUserId(userId);
    return { data: deliveries.map((delivery) => delivery.toPrimitives()) };
  }
}
