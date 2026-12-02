import type { Role } from './roles';

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface AuthUsuario {
  id: string;
  nome: string;
  email: string;
  role: Role;
  oficinaId: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  usuario: AuthUsuario;
}

export interface RefreshRequest {
  refreshToken: string;
}

export type RefreshResponse = LoginResponse;

export interface LogoutRequest {
  refreshToken: string;
}

export type MeResponse = AuthUsuario;
