import { useEffect, useState } from 'react';

function formatar(ms: number): string {
  const totalMinutos = Math.floor(ms / 60000);
  const horas = Math.floor(totalMinutos / 60);
  const minutos = totalMinutos % 60;
  return horas > 0 ? `${horas}h${minutos.toString().padStart(2, '0')}` : `${minutos}min`;
}

/** Cronômetro client-side: recalcula a cada segundo a partir de um timestamp ISO fixo do servidor. */
export function useElapsedTime(iniciadoEmIso: string | null): string | null {
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    if (!iniciadoEmIso) return;
    const intervalo = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [iniciadoEmIso]);

  if (!iniciadoEmIso) return null;
  return formatar(agora - new Date(iniciadoEmIso).getTime());
}
