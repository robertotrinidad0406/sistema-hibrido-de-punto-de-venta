import { Policy } from '@nestjs/authorization';
import type { AuthUser } from './auth.types.js';

@Policy()
export class RolePolicy {
  admin(user: AuthUser | null): boolean {
    return user?.role.name === 'Administrador/Dueño';
  }

  cashier(user: AuthUser | null): boolean {
    return this.admin(user) || user?.role.name === 'Cajero';
  }

  client(user: AuthUser | null): boolean {
    return this.admin(user) || user?.role.name === 'Cliente web';
  }
}
