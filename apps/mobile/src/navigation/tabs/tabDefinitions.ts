import type { ComponentType } from 'react';
import { EntradaStackNavigator } from '../EntradaStackNavigator';
import { KanbanStackNavigator } from '../KanbanStackNavigator';
import { MaisStackNavigator } from '../MaisStackNavigator';
import { MecanicoStackNavigator } from '../MecanicoStackNavigator';
import { PainelStackNavigator } from '../PainelStackNavigator';
import { PecasScreen } from '../../screens/pecas/PecasScreen';
import { PlaceholderHomeScreen } from '../../screens/shared/PlaceholderHomeScreen';
import type { IoniconName } from '../../shared/icon';

export interface TabConfig {
  name: string;
  label: string;
  icon: IoniconName;
  component: ComponentType<any>;
  emphasis?: 'central';
}

export const painelTab: TabConfig = { name: 'Painel', label: 'Painel', icon: 'grid-outline', component: PainelStackNavigator };
export const kanbanTab: TabConfig = { name: 'Kanban', label: 'Kanban', icon: 'car-outline', component: KanbanStackNavigator };
export const entradaTab: TabConfig = {
  name: 'Entrada',
  label: 'Entrada',
  icon: 'add',
  component: EntradaStackNavigator,
  emphasis: 'central',
};
export const pecasTab: TabConfig = { name: 'Peças', label: 'Peças', icon: 'cube-outline', component: PecasScreen };
export const maisTab: TabConfig = { name: 'Mais', label: 'Mais', icon: 'ellipsis-horizontal', component: MaisStackNavigator };

export const mecanicoHomeTab: TabConfig = {
  name: 'MinhasOS',
  label: 'Minhas OS',
  icon: 'construct-outline',
  component: MecanicoStackNavigator,
};

export const placeholderHomeTab: TabConfig = {
  name: 'Inicio',
  label: 'Início',
  icon: 'home-outline',
  component: PlaceholderHomeScreen,
};
