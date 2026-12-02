import { FAMILIA_POR_STATUS, type OrdemServicoResumo } from '@oficina/shared';
import { OSCardExecucao } from './OSCardExecucao';
import { OSCardFinalizado } from './OSCardFinalizado';
import { OSCardPreExecucao } from './OSCardPreExecucao';

interface Props {
  os: OrdemServicoResumo;
  onAbrir: () => void;
}

export function OSCard({ os, onAbrir }: Props) {
  switch (FAMILIA_POR_STATUS[os.status]) {
    case 'EXECUCAO':
      return <OSCardExecucao os={os} onAbrir={onAbrir} />;
    case 'FINALIZACAO':
      return <OSCardFinalizado os={os} onAbrir={onAbrir} />;
    default:
      return <OSCardPreExecucao os={os} onAbrir={onAbrir} />;
  }
}
