import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ChatOSScreen } from '../screens/chat/ChatOSScreen';
import { GestorHomeScreen } from '../screens/gestor/GestorHomeScreen';
import { OSAuditoriaScreen } from '../screens/kanban/OSAuditoriaScreen';
import { OSDetalheScreen } from '../screens/kanban/OSDetalheScreen';
import type { PainelStackParamList } from './types';

const Stack = createNativeStackNavigator<PainelStackParamList>();

export function PainelStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Painel" component={GestorHomeScreen} />
      <Stack.Screen name="OSDetalhe" component={OSDetalheScreen} options={{ presentation: 'modal' }} />
      <Stack.Screen name="OSAuditoria" component={OSAuditoriaScreen} />
      <Stack.Screen name="ChatOS" component={ChatOSScreen} />
    </Stack.Navigator>
  );
}
