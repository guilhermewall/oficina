export interface CustoFuncionarioResumo {
  id: string;
  salarioBase: number;
  encargosPct: number;
  provisaoFeriasPct: number;
  provisaoDecimoPct: number;
  beneficiosMensais: number;
  outrosCustosMensais: number;
  horasProdutivasMes: number;
  vigenciaInicio: string;
  vigenciaFim: string | null;
  custoMensalTotal: number;
  custoHoraProdutiva: number;
}

export interface FuncionarioComCustoResumo {
  usuarioId: string;
  usuarioNome: string;
  role: string;
  custoVigente: CustoFuncionarioResumo | null;
}

export interface CriarCustoFuncionarioRequest {
  salarioBase: number;
  encargosPct: number;
  provisaoFeriasPct: number;
  provisaoDecimoPct: number;
  beneficiosMensais: number;
  outrosCustosMensais?: number;
  horasProdutivasMes: number;
  vigenciaInicio?: string;
}
