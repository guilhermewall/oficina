import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { AppNavigator } from './AppNavigator';
import { AuthNavigator } from './AuthNavigator';

export function RootNavigator() {
  const status = useAuthStore((state) => state.status);

  // 'booting' renderiza nada: a splash nativa continua visível até resolver
  // (ver App.tsx), então não precisamos de um spinner aqui.
  if (status === 'booting') {
    return null;
  }

  return <NavigationContainer>{status === 'authenticated' ? <AppNavigator /> : <AuthNavigator />}</NavigationContainer>;
}
