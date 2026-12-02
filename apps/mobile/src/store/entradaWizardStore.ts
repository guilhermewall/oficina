import { create } from 'zustand';

interface EntradaWizardState {
  /** Gravado antes de a OS existir (Etapa 1) — depois é enviado como OSMidia assim que a OS é criada. */
  audioReclamacaoUri: string | null;
  setAudioReclamacaoUri: (uri: string | null) => void;
  reset: () => void;
}

export const useEntradaWizardStore = create<EntradaWizardState>((set) => ({
  audioReclamacaoUri: null,
  setAudioReclamacaoUri: (uri) => set({ audioReclamacaoUri: uri }),
  reset: () => set({ audioReclamacaoUri: null }),
}));
