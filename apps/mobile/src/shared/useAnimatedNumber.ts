import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

/**
 * Anima um número até `alvo`. Na primeira renderização (ou sempre que
 * `resetKey` mudar — ex: o período selecionado no painel) reinicia do zero e
 * conta pra cima; fora isso (ex: a atualização automática a cada 60s com o
 * mesmo período) só desliza suavemente do valor atual pro novo, sem resetar —
 * senão todo KPI piscaria pra zero a cada refresh silencioso em segundo plano.
 */
export function useAnimatedNumber(alvo: number, resetKey?: unknown, duracaoMs = 700): number {
  const valorAnimado = useRef(new Animated.Value(0)).current;
  const [valorAtual, setValorAtual] = useState(0);
  const primeiraVez = useRef(true);
  const resetKeyAnterior = useRef(resetKey);

  useEffect(() => {
    const deveReiniciarDoZero = primeiraVez.current || resetKeyAnterior.current !== resetKey;
    primeiraVez.current = false;
    resetKeyAnterior.current = resetKey;

    if (deveReiniciarDoZero) {
      valorAnimado.setValue(0);
    }

    const animacao = Animated.timing(valorAnimado, {
      toValue: alvo,
      duration: duracaoMs,
      useNativeDriver: false,
    });
    animacao.start();

    const id = valorAnimado.addListener(({ value }) => setValorAtual(value));
    return () => {
      valorAnimado.removeListener(id);
      animacao.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo, resetKey, duracaoMs]);

  return valorAtual;
}
