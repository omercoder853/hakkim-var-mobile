import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import {
  AuthError,
  AuthField,
  AuthPasswordField,
  AuthShell,
  AuthSubmitButton,
  authFormStyles,
} from '@/features/auth/AuthComponents';
import { useAuth } from '@/contextapis/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async () => {
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage('Geçerli bir e-posta adresi girin.');
      return;
    }
    if (!password) {
      setErrorMessage('Şifrenizi girin.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await login(normalizedEmail, password);
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Bir hata oluştu. Lütfen tekrar deneyin.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Tekrar hoş geldiniz"
      subtitle="Devam etmek için hesabınıza giriş yapın."
      prompt="Henüz hesabınız yok mu?"
      actionLabel="Hesap oluşturun"
      onAction={() => router.replace('../register')}>
      <View style={authFormStyles.form}>
        <AuthField
          label="E-posta"
          icon="mail-outline"
          value={email}
          onChangeText={setEmail}
          placeholder="ornek@mail.com"
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          returnKeyType="next"
          editable={!isSubmitting}
          maxLength={254}
        />
        <AuthPasswordField
          label="Şifre"
          value={password}
          onChangeText={setPassword}
          placeholder="Şifrenizi girin"
          returnKeyType="done"
          onSubmitEditing={() => {
            Keyboard.dismiss();
            void submit();
          }}
          editable={!isSubmitting}
          maxLength={128}
        />
        {errorMessage ? <AuthError message={errorMessage} /> : null}
        <AuthSubmitButton label="Giriş yap" isSubmitting={isSubmitting} onPress={submit} />
      </View>
    </AuthShell>
  );
}
