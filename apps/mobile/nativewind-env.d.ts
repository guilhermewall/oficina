/// <reference types="nativewind/types" />

export {};

// Corpo vazio (não `declare module '*.css';` sozinho) — TypeScript 6 ligou
// `noUncheckedSideEffectImports` por padrão, e só a forma com chaves conta
// como declaração de módulo de verdade pra esse import de efeito colateral.
declare module '*.css' {}

// Fallback explícito: a cadeia de referência automática do NativeWind
// (nativewind/types -> react-native-css-interop/types) não está batendo com
// os tipos do react-native/react-native-safe-area-context nesta combinação
// de versões. Declara `className` direto nos componentes que usamos.
declare module 'react-native' {
  interface ViewProps {
    className?: string;
  }
  interface TextProps {
    className?: string;
  }
  interface TextInputProps {
    className?: string;
  }
  interface PressableProps {
    className?: string;
  }
  interface ImageProps {
    className?: string;
  }
  interface ScrollViewProps {
    className?: string;
    contentContainerClassName?: string;
  }
}

declare module 'react-native-safe-area-context' {
  interface SafeAreaViewProps {
    className?: string;
  }
}
