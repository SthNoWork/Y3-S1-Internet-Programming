export type AccountRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  role: AccountRole;
}
