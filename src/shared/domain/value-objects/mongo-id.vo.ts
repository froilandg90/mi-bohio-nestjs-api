import { InvalidMongoIdError } from '../errors/http-domain.errors.js';

export class MongoId {
  private constructor(public readonly value: string) {}

  static create(value: string): MongoId {
    if (!/^[\da-f]{24}$/i.test(value)) {
      throw new InvalidMongoIdError();
    }

    return new MongoId(value.toLowerCase());
  }
}
