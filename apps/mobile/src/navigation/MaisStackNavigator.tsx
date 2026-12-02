import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FuncionarioCustoFormScreen } from '../screens/funcionarios/FuncionarioCustoFormScreen';
import { FuncionariosScreen } from '../screens/funcionarios/FuncionariosScreen';
import { MaisScreen } from '../screens/shared/MaisScreen';
import type { MaisStackParamList } from './types';

const Stack = createNativeStackNavigator<MaisStackParamList>();

export function MaisStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Mais" component={MaisScreen} />
      <Stack.Screen name="Funcionarios" component={FuncionariosScreen} />
      <Stack.Screen name="FuncionarioCustoForm" component={FuncionarioCustoFormScreen} />
    </Stack.Navigator>
  );
}
