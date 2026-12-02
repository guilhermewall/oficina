import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { Pressable, View } from 'react-native';

export function CentralTabButton({ onPress }: BottomTabBarButtonProps) {
  return (
    <View className="flex-1 items-center justify-center">
      <Pressable
        onPress={onPress as unknown as (() => void) | undefined}
        className="-mt-6 h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 shadow-lg active:bg-slate-800"
      >
        <Ionicons name="add" size={26} color="white" />
      </Pressable>
    </View>
  );
}
