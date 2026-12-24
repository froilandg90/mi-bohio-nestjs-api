import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import type { PasswordHasherPort } from '../../../../application/ports/out/password-hasher.port.js';

const DUMMY_BCRYPT_HASH =
  '$2b$10$N3bCZmHcipOeQPTzWCrr/um/8moVZ5UdsgcHnvoOHxRtG9gWQUQMC';

@Injectable()
export class BcryptPasswordHasherAdapter implements PasswordHasherPort {
  hash(password: string): Promise<string> {
    return hash(password, 10);
  }

  verify(password: string, passwordHash: string): Promise<boolean> {
    return compare(password, passwordHash);
  }

  async dummyVerify(password: string): Promise<void> {
    await compare(password, DUMMY_BCRYPT_HASH);
  }
}
