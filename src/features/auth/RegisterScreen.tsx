import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAuth, type RegisterInput } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import {
  AuthError,
  AuthField,
  AuthPasswordField,
  AuthShell,
  AuthSubmitButton,
  authFormStyles,
} from '@/features/auth/AuthComponents';

const GENDER_OPTIONS = [
  { label: 'Kadın', value: 'kadın' },
  { label: 'Erkek', value: 'erkek' },
  { label: 'Belirtmek istemiyorum', value: 'belirtmek istemiyorum' },
] as const;

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const { showToast } = useFeedback();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<RegisterInput['gender'] | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async () => {
    const normalizedEmail = email.trim();
    const normalizedName = fullName.trim();
    const parsedAge = Number(age);

    if (!normalizedName) {
      setErrorMessage('Adınızı ve soyadınızı girin.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage('Geçerli bir e-posta adresi girin.');
      return;
    }
    if (!age.trim() || !Number.isInteger(parsedAge) || parsedAge < 0) {
      setErrorMessage('Geçerli bir yaş girin.');
      return;
    }
    if (!gender) {
      setErrorMessage('Cinsiyet tercihinizi seçin.');
      return;
    }
    if (!password) {
      setErrorMessage('Şifrenizi girin.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Girdiğiniz şifreler eşleşmiyor.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const result = await register({
        email: normalizedEmail,
        password,
        full_name: normalizedName,
        age: parsedAge,
        gender,
      });

      showToast(
        'Kayıt başarılı',
        result.emailConfirmationRequired
          ? 'Giriş yapmadan önce e-posta adresinizi doğrulayın.'
          : 'Yeni hesabınızla giriş yapabilirsiniz.',
        'success',
      );
    } catch (error) {
      showToast(
        'Kayıt başarısız',
        error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
        'danger',
      );
    } finally {
      setIsSubmitting(false);
      router.replace('../login');
    }
  };

  return (
    <AuthShell
      title="Aramıza katılın"
      subtitle="Hesabınızı oluşturun, haklarınızı takip etmeye başlayın."
      prompt="Zaten hesabınız var mı?"
      actionLabel="Giriş yapın"
      onAction={() => router.replace('../login')}>
      <View style={authFormStyles.form}>
        <AuthField
          label="Ad soyad"
          icon="person-outline"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Adınız ve soyadınız"
          textContentType="name"
          autoComplete="name"
          autoCapitalize="words"
          returnKeyType="next"
          editable={!isSubmitting}
          maxLength={120}
        />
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
        <AuthField
          label="Yaş"
          icon="calendar-outline"
          value={age}
          onChangeText={(value) => setAge(value.replace(/\D/g, '').slice(0, 3))}
          placeholder="Yaşınız"
          keyboardType="number-pad"
          returnKeyType="next"
          editable={!isSubmitting}
          maxLength={3}
        />
        <View style={authFormStyles.genderField}>
          <Text style={authFormStyles.genderLabel}>Cinsiyet</Text>
          <View style={authFormStyles.genderOptions}>
            {GENDER_OPTIONS.map((option) => {
              const isSelected = gender === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  disabled={isSubmitting}
                  onPress={() => setGender(option.value)}
                  style={[
                    authFormStyles.genderOption,
                    isSelected && authFormStyles.genderOptionSelected,
                  ]}>
                  <Text
                    style={[
                      authFormStyles.genderOptionText,
                      isSelected && authFormStyles.genderOptionTextSelected,
                    ]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <AuthPasswordField
          label="Şifre"
          value={password}
          onChangeText={setPassword}
          placeholder="Şifrenizi oluşturun"
          isNewPassword
          returnKeyType="next"
          editable={!isSubmitting}
          maxLength={128}
        />
        <AuthPasswordField
          label="Şifre tekrarı"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Şifrenizi tekrar girin"
          isNewPassword
          returnKeyType="done"
          onSubmitEditing={submit}
          editable={!isSubmitting}
          maxLength={128}
        />
        {errorMessage ? <AuthError message={errorMessage} /> : null}
        <AuthSubmitButton label="Hesap oluştur" isSubmitting={isSubmitting} onPress={submit} />
      </View>
    </AuthShell>
  );
}
