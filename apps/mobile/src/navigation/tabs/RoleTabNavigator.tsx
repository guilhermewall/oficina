import { Ionicons } from '@expo/vector-icons';
import { ROLE_LABELS } from '@oficina/shared';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useRef, useState } from 'react';
import { useLogoutMutation } from '../../services/api/authApi';
import { MenuOpcoes, type OpcaoMenu } from '../../shared/MenuOpcoes';
import { useAuthStore } from '../../store/authStore';
import { CentralTabButton } from './CentralTabButton';
import { TABS_BY_ROLE } from './tabsByRole';

const Tab = createBottomTabNavigator();

const ATIVO = '#0f172a';
const INATIVO = '#94a3b8';

export function RoleTabNavigator() {
  const usuario = useAuthStore((state) => state.usuario);
  const role = usuario?.role;
  const tabs = role ? TABS_BY_ROLE[role] : [];
  const podeVerCustoFuncionario = role === 'FINANCEIRO' || role === 'PROPRIETARIO';
  const logoutMutation = useLogoutMutation();
  const [menuMaisAberto, setMenuMaisAberto] = useState(false);
  // Guardado no tabPress: é o único momento em que temos a navigation da própria
  // aba "Mais" à mão pra usar depois, quando o usuário tocar num item do menu.
  const navegacaoMaisRef = useRef<{ navigate: (nome: string, params?: object) => void } | null>(null);

  const opcoesMais: Array<OpcaoMenu | null> = [
    podeVerCustoFuncionario
      ? {
          icone: 'cash-outline',
          label: 'Custo de funcionários',
          onPress: () => navegacaoMaisRef.current?.navigate('Mais', { screen: 'Funcionarios' }),
        }
      : null,
    { icone: 'log-out-outline', label: 'Sair', destrutivo: true, onPress: () => logoutMutation.mutate() },
  ];

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: ATIVO,
          tabBarInactiveTintColor: INATIVO,
          tabBarStyle: { borderTopColor: '#e2e8f0' },
        }}
      >
        {tabs.map((tab) => (
          <Tab.Screen
            key={tab.name}
            name={tab.name}
            component={tab.component}
            options={{
              title: tab.label,
              tabBarIcon: ({ color, size }) => <Ionicons name={tab.icon} size={size} color={color} />,
              ...(tab.emphasis === 'central' ? { tabBarButton: (props) => <CentralTabButton {...props} /> } : {}),
            }}
            listeners={
              tab.name === 'Mais'
                ? ({ navigation }) => ({
                    tabPress: (e) => {
                      e.preventDefault();
                      navegacaoMaisRef.current = navigation;
                      setMenuMaisAberto(true);
                    },
                  })
                : undefined
            }
          />
        ))}
      </Tab.Navigator>

      <MenuOpcoes
        visivel={menuMaisAberto}
        onFechar={() => setMenuMaisAberto(false)}
        ancoragem="rodape-direita"
        titulo={usuario?.nome}
        subtitulo={role ? ROLE_LABELS[role] : undefined}
        opcoes={opcoesMais.filter((opcao): opcao is OpcaoMenu => opcao !== null)}
      />
    </>
  );
}
