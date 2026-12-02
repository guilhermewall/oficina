import { zodResolver } from '@hookform/resolvers/zod';
import { LOGIN_ROLE_OPTIONS, ROLE_LABELS, type Role } from '@oficina/shared';
import { Ionicons } from '@expo/vector-icons';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { z } from 'zod';
import { apiClient } from '../../services/api/client';
import { useLoginMutation } from '../../services/api/authApi';
import { tokenStorage } from '../../services/tokenStorage';
import { useAuthStore } from '../../store/authStore';
import { ROLE_META } from './roleMeta';

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(6, 'Mínimo de 6 caracteres'),
});

type LoginForm = z.infer<typeof loginSchema>;

const NEUTRAL_ICON_COLOR = '#0f172a';

function showComingSoon(text: string) {
  Toast.show({ type: 'info', text1: text });
}

export function LoginScreen() {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const loginMutation = useLoginMutation();
  const signIn = useAuthStore((state) => state.signIn);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
  });

  async function onSubmit(values: LoginForm) {
    setApiError(null);
    try {
      const result = await loginMutation.mutateAsync(values);

      // O card é mais que UX aqui: se não bater com o papel real do cadastro
      // (dono da senha), barramos a entrada — revoga o token recém-emitido e
      // pede pra escolher o papel certo, em vez de deixar entrar mesmo assim.
      if (selectedRole && result.usuario.role !== selectedRole) {
        await apiClient.post('/auth/logout', { refreshToken: result.refreshToken }).catch(() => undefined);
        setApiError(
          `Esse e-mail está cadastrado como ${ROLE_LABELS[result.usuario.role]}. Selecione "${ROLE_LABELS[result.usuario.role]}" pra entrar.`,
        );
        return;
      }

      await tokenStorage.setTokens(result.accessToken, result.refreshToken);
      signIn(result.usuario);
    } catch (e) {
      // Erro de rede (servidor fora do ar, URL errada, sem conexão) não é a
      // mesma coisa que credenciais erradas — misturar os dois já causou
      // confusão real aqui (usuário desconfiou da senha quando era a URL da API).
      if (isAxiosError(e) && !e.response) {
        setApiError('Não foi possível conectar ao servidor. Verifique sua conexão e a URL da API configurada.');
      } else {
        setApiError('E-mail ou senha inválidos.');
      }
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="gap-8 px-6 py-10">
          <View className="items-center gap-4">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-slate-900">
              <Ionicons name="car-sport-outline" size={28} color="white" />
            </View>
            <View className="items-center gap-1">
              <Text className="text-2xl font-bold text-slate-900">Entrar na oficina</Text>
              <Text className="text-center text-base text-slate-500">Use o e-mail e a senha do seu cadastro</Text>
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-slate-700">Oficina</Text>
            {/* Decorativo por enquanto: só existe uma oficina real (Fase 1). */}
            <Pressable
              onPress={() => showComingSoon('Em breve: múltiplas oficinas')}
              className="flex-row items-center gap-3 rounded-xl border border-slate-200 px-4 py-3"
            >
              <View className="h-7 w-7 items-center justify-center rounded-lg bg-slate-900">
                <Text className="text-xs font-bold text-white">OF</Text>
              </View>
              <Text className="flex-1 text-base text-slate-900">Minha oficina</Text>
              <Ionicons name="chevron-down" size={18} color="#64748b" />
            </Pressable>
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-slate-700">E-mail ou usuário</Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  className="rounded-xl border border-slate-200 px-4 py-3 text-base leading-6 text-slate-900"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  placeholder="voce@oficina.dev"
                  placeholderTextColor="#94a3b8"
                  textAlignVertical="center"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.email ? <Text className="text-sm text-red-600">{errors.email.message}</Text> : null}
          </View>

          <View className="gap-1.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-medium text-slate-700">Senha</Text>
              <Pressable onPress={() => showComingSoon('Funcionalidade em desenvolvimento')}>
                <Text className="text-sm font-medium text-slate-900">Esqueci</Text>
              </Pressable>
            </View>
            <View className="flex-row items-center rounded-xl border border-slate-200 pr-2">
              <Controller
                control={control}
                name="senha"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    className="flex-1 px-4 py-3 text-base leading-6 text-slate-900"
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry={!showPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#94a3b8"
                    textAlignVertical="center"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8} className="px-2 py-1">
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748b" />
              </Pressable>
            </View>
            {errors.senha ? <Text className="text-sm text-red-600">{errors.senha.message}</Text> : null}
          </View>

          <View className="gap-3">
            <View>
              <Text className="text-base font-semibold text-slate-900">Como você vai usar hoje?</Text>
              <Text className="mt-1 text-sm text-slate-500">
                Isso só ajusta a tela inicial — seu acesso real é definido pelo cadastro.
              </Text>
            </View>

            <View className="gap-2">
              {LOGIN_ROLE_OPTIONS.map((role) => {
                const meta = ROLE_META[role];
                const selected = role === selectedRole;
                return (
                  <Pressable
                    key={role}
                    onPress={() => setSelectedRole(role)}
                    className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${
                      selected ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <View
                      className={`h-9 w-9 items-center justify-center rounded-xl ${
                        selected ? 'bg-white' : 'bg-slate-100'
                      }`}
                    >
                      <Ionicons name={meta.icon} size={18} color={NEUTRAL_ICON_COLOR} />
                    </View>
                    <View className="flex-1">
                      <Text className={`text-base font-semibold ${selected ? 'text-white' : 'text-slate-900'}`}>
                        {ROLE_LABELS[role]}
                      </Text>
                      <Text className={`text-xs ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                        {meta.description}
                      </Text>
                    </View>
                    {selected ? <Ionicons name="checkmark-circle" size={20} color="white" /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {apiError ? <Text className="text-sm text-red-600">{apiError}</Text> : null}

          <Pressable
            onPress={() => void handleSubmit(onSubmit)()}
            disabled={loginMutation.isPending || !selectedRole}
            className="items-center rounded-xl bg-slate-900 py-4 active:bg-slate-800 disabled:opacity-40"
          >
            {loginMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-base font-semibold text-white">Entrar</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
