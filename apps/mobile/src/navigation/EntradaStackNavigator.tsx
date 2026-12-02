import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EntradaVeiculoScreen } from '../screens/entrada-veiculo/EntradaVeiculoScreen';
import { RevisaoEntradaScreen } from '../screens/entrada-veiculo/RevisaoEntradaScreen';
import { VistoriaEntradaScreen } from '../screens/entrada-veiculo/VistoriaEntradaScreen';
import type { EntradaStackParamList } from './types';

const Stack = createNativeStackNavigator<EntradaStackParamList>();

export function EntradaStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="EntradaVeiculo" component={EntradaVeiculoScreen} />
      <Stack.Screen name="VistoriaEntrada" component={VistoriaEntradaScreen} />
      <Stack.Screen name="RevisaoEntrada" component={RevisaoEntradaScreen} />
    </Stack.Navigator>
  );
}
