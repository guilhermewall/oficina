import { useEffect } from 'react';
import { fetchMe } from '../services/api/authApi';
import { tokenStorage } from '../services/tokenStorage';
import { useAuthStore } from '../store/authStore';

/**
 * Roda uma vez no boot do app: decide entre `authenticated`/`unauthenticated`
 * antes do RootNavigator escolher qual navigator renderizar.
 */
export function useAuthBootstrap() {
  const signIn = useAuthStore((state) => state.signIn);
  const signOut = useAuthStore((state) => state.signOut);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const accessToken = await tokenStorage.getAccessToken();
      if (!accessToken) {
        if (!cancelled) signOut();
        return;
      }

      try {
        const usuario = await fetchMe();
        if (!cancelled) signIn(usuario);
      } catch {
        if (!cancelled) signOut();
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [signIn, signOut]);
}
