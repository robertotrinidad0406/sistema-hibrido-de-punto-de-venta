import type { RoleName } from '../roles.js';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  role: RoleName;
}
