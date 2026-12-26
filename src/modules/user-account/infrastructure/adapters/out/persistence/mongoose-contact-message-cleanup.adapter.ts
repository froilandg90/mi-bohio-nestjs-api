import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import type { AccountContactMessagesCleanupPort } from '../../../../application/ports/out/account-deletion.port.js';

@Injectable()
export class MongooseContactMessageCleanupAdapter
  implements AccountContactMessagesCleanupPort
{
  constructor(
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async deleteForUser(userId: string): Promise<void> {
    await this.connection
      .collection('contactmessages')
      .deleteMany({ 'user.id': userId });
  }
}
