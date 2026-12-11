export type AuthUser = {
  id: number;
  roleId: number;
  name: string;
  email: string;
  isActive: boolean;
  role: {
    id: number;
    name: string;
  };
};

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
