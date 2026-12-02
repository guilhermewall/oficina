import type { LoginResponse, MeResponse } from '@oficina/shared';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { tokenStorage } from '../tokenStorage';
import { apiClient } from './client';

export async function fetchMe(): Promise<MeResponse> {
  const { data } = await apiClient.get<MeResponse>('/auth/me');
  return data;
}

/**
 * Não persiste token nem chama signIn() aqui de propósito — quem decide isso
 * é o LoginScreen, depois de confirmar que o papel selecionado bate com o
 * papel real (`usuario.role`) devolvido pelo backend. Ver LoginScreen.tsx.
 */
export function useLoginMutation() {
  return useMutation({
    mutationFn: async ({ email, senha }: { email: string; senha: string }) => {
      const { data } = await apiClient.post<LoginResponse>('/auth/login', { email, senha });
      return data;
    },
  });
}

export function useLogoutMutation() {
  const signOut = useAuthStore((state) => state.signOut);

  return useMutation({
    mutationFn: async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (refreshToken) {
        await apiClient.post('/auth/logout', { refreshToken }).catch(() => undefined);
      }
    },
    onSettled: async () => {
      await tokenStorage.clear();
      signOut();
    },
  });
}
