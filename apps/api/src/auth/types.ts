import { Role } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  nome: string;
  email: string;
  role: Role;
  oficinaId: string;
}
