import { describe, expect, it } from 'vitest';
import { InvalidMongoIdError } from '../errors/http-domain.errors.js';
import { MongoId } from './mongo-id.vo.js';

describe('MongoId', () => {
  it('normalizes valid hexadecimal ids', () => {
    expect(MongoId.create('66F000000000000000000001').value).toBe(
      '66f000000000000000000001',
    );
  });

  it('rejects values that are not 24 hexadecimal characters', () => {
    expect(() => MongoId.create('not-an-object-id')).toThrow(
      InvalidMongoIdError,
    );
  });
});
