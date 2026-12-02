import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ChatOSScreen } from '../screens/chat/ChatOSScreen';
import { MecanicoHomeScreen } from '../screens/mecanico/MecanicoHomeScreen';
import type { MecanicoStackParamList } from './types';

const Stack = createNativeStackNavigator<MecanicoStackParamList>();

export function MecanicoStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MecanicoHome" component={MecanicoHomeScreen} />
      <Stack.Screen name="ChatOS" component={ChatOSScreen} />
    </Stack.Navigator>
  );
}
