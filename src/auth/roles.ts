export const Roles = {
  ADMIN: 'Administrador',
  CASHIER: 'Cajero',
  CUSTOMER: 'Cliente web',
} as const;

export type RoleName = (typeof Roles)[keyof typeof Roles];
