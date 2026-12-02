import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Modal, Pressable, type ViewProps } from 'react-native';

interface Props {
  visivel: boolean;
  onFechar: () => void;
  children: ViewProps['children'];
  /** classes do painel branco (gap/padding variam por sheet). */
  className?: string;
}

const DURACAO_MS = 220;
const ALTURA_TELA = Dimensions.get('window').height;

/**
 * Modal em formato de sheet que sobe do rodapé. Anima o fundo (opacity) e o
 * painel (translateY) separadamente — o <Modal animationType="slide"> nativo
 * anima tudo junto, o que fazia o fundo escuro "subir" junto com o conteúdo
 * em vez de simplesmente escurecer.
 */
export function BottomSheetModal({ visivel, onFechar, children, className = 'gap-3' }: Props) {
  const progresso = useRef(new Animated.Value(0)).current;
  const [montado, setMontado] = useState(visivel);

  useEffect(() => {
    if (visivel) {
      setMontado(true);
      Animated.timing(progresso, { toValue: 1, duration: DURACAO_MS, useNativeDriver: true }).start();
    } else if (montado) {
      Animated.timing(progresso, { toValue: 0, duration: DURACAO_MS, useNativeDriver: true }).start(() => setMontado(false));
    }
  }, [visivel, montado, progresso]);

  if (!montado) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={onFechar}>
      <Animated.View style={{ flex: 1, backgroundColor: '#000', opacity: Animated.multiply(progresso, 0.4) }}>
        <Pressable style={{ flex: 1 }} onPress={onFechar} />
      </Animated.View>

      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          transform: [{ translateY: progresso.interpolate({ inputRange: [0, 1], outputRange: [ALTURA_TELA, 0] }) }],
        }}
      >
        <Pressable className={`rounded-t-3xl bg-white px-6 pb-10 pt-5 ${className}`} onPress={(evento) => evento.stopPropagation()}>
          {children}
        </Pressable>
      </Animated.View>
    </Modal>
  );
}
