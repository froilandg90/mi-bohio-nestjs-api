import { Inject, Injectable } from '@nestjs/common';
import { NOTIFICATION_READ_REPOSITORY_PORT } from '../ports/out/notification-read-repository.port.js';
import type { NotificationReadRepositoryPort } from '../ports/out/notification-read-repository.port.js';

@Injectable()
export class GetSearchPreferencesUseCase {
  constructor(
    @Inject(NOTIFICATION_READ_REPOSITORY_PORT)
    private readonly repository: NotificationReadRepositoryPort,
  ) {}

  async execute(
    userId: string,
    referenceDate = new Date(),
  ): Promise<{ data: Record<string, unknown>[] }> {
    const preferences =
      await this.repository.findSearchPreferencesByUserId(userId);
    return {
      data: preferences.map((preference) =>
        preference.toPrimitives(referenceDate)
      ),
    };
  }
}
