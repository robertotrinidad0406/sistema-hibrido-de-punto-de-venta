import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { CredentialsService } from '../credentials.service.js';
import type { AuthUser } from '../auth.types.js';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private readonly credentials: CredentialsService) {
    super({ usernameField: 'email' });
  }

  validate(email: string, password: string): Promise<AuthUser> {
    return this.credentials.verify(email, password);
  }
}
