import type { AuthUsuario } from '@oficina/shared';
import { create } from 'zustand';

export type AuthStatus = 'booting' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  usuario: AuthUsuario | null;
  signIn: (usuario: AuthUsuario) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'booting',
  usuario: null,
  signIn: (usuario) => set({ status: 'authenticated', usuario }),
  signOut: () => set({ status: 'unauthenticated', usuario: null }),
}));
