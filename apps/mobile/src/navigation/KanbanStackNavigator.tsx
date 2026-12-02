import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ChatOSScreen } from '../screens/chat/ChatOSScreen';
import { KanbanScreen } from '../screens/kanban/KanbanScreen';
import { OSAuditoriaScreen } from '../screens/kanban/OSAuditoriaScreen';
import { OSDetalheScreen } from '../screens/kanban/OSDetalheScreen';
import type { KanbanStackParamList } from './types';

const Stack = createNativeStackNavigator<KanbanStackParamList>();

export function KanbanStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Kanban" component={KanbanScreen} />
      <Stack.Screen name="OSDetalhe" component={OSDetalheScreen} options={{ presentation: 'modal' }} />
      <Stack.Screen name="OSAuditoria" component={OSAuditoriaScreen} />
      <Stack.Screen name="ChatOS" component={ChatOSScreen} />
    </Stack.Navigator>
  );
}
