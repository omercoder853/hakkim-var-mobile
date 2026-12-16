import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { savePersonalInfoPin } from '@/features/profile/services/sensitiveProfileStorage';
import { digitsOnly } from '@/features/profile/utils/personalInfoValidation';

type PersonalInfoPinModalProps = {
  visible: boolean;
  isUpdating: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export function PersonalInfoPinModal({
  visible,
  isUpdating,
  onClose,
  onSuccess,
}: PersonalInfoPinModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
      statusBarTranslucent
      transparent
      visible={visible}>
      {visible ? (
        <PersonalInfoPinModalContent
          isSubmitting={isSubmitting}
          isUpdating={isUpdating}
          onClose={onClose}
          onSubmittingChange={setIsSubmitting}
          onSuccess={onSuccess}
        />
      ) : null}
    </Modal>
  );
}

function PersonalInfoPinModalContent({
  isUpdating,
  isSubmitting,
  onSubmittingChange,
  onClose,
  onSuccess,
}: {
  isUpdating: boolean;
  isSubmitting: boolean;
  onSubmittingChange: (submitting: boolean) => void;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { user, login } = useAuth();
  const { showToast } = useFeedback();

  const [accountPassword, setAccountPassword] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showAccountPassword, setShowAccountPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    if (!user?.email || !user?.id) {
      setErrorMessage('Oturum bilgisi bulunamadı. Lütfen yeniden giriş yapın.');
      return;
    }

    if (!accountPassword) {
      setErrorMessage('Devam etmek için mevcut hesap şifrenizi girin.');
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      setErrorMessage('Gizli bilgi şifresi tam 6 haneli rakamlardan oluşmalıdır.');
      return;
    }

    if (pin !== confirmPin) {
      setErrorMessage('Girdiğiniz 6 haneli şifreler eşleşmiyor.');
      return;
    }

    setErrorMessage(null);
    onSubmittingChange(true);

    try {
      await login(user.email, accountPassword);
      const saved = await savePersonalInfoPin(user.id, pin);
      if (!saved) {
        throw new Error('Gizli bilgi şifresi güvenli depolamaya kaydedilemedi.');
      }

      showToast(
        isUpdating ? 'Şifre güncellendi' : 'Şifre oluşturuldu',
        'Gizli kişisel bilgileriniz artık 6 haneli şifrenizle korunuyor.',
        'success',
      );
      onSuccess();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Hesap şifresi doğrulanamadı. Lütfen tekrar deneyin.',
      );
    } finally {
      onSubmittingChange(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.overlay}>
      <Pressable
        disabled={isSubmitting}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="key-outline" size={20} color={Colors.active} />
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>
              {isUpdating ? 'Gizli Bilgi Şifresini Güncelle' : 'Gizli Bilgi Şifresi Oluştur'}
            </Text>
            <Text style={styles.subtitle}>
              Önce hesap şifrenizle kimliğinizi doğrulayın, ardından 6 haneli sayısal PIN belirleyin.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            disabled={isSubmitting}
            hitSlop={10}
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
            <Ionicons name="close" size={20} color={Colors.secondaryText} />
          </Pressable>
        </View>

        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.formBody}>
          <View style={styles.infoNote}>
            <Ionicons name="shield-checkmark-outline" size={16} color={Colors.active} />
            <Text style={styles.infoNoteText}>
              Şifreniz yalnızca bu cihazdaki güvenli alanda saklanır. Unutursanız buradan yeniden tanımlayabilirsiniz.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Hesap Şifreniz</Text>
            <View style={styles.inputShell}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.inactive} />
              <TextInput
                accessibilityLabel="Hesap Şifreniz"
                autoCapitalize="none"
                autoComplete="current-password"
                autoCorrect={false}
                editable={!isSubmitting}
                onChangeText={(text) => {
                  setAccountPassword(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="Uygulama giriş şifreniz"
                placeholderTextColor={Colors.inactive}
                secureTextEntry={!showAccountPassword}
                selectionColor={Colors.active}
                style={styles.input}
                textContentType="password"
                value={accountPassword}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showAccountPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                hitSlop={10}
                onPress={() => setShowAccountPassword((prev) => !prev)}>
                <Ionicons
                  name={showAccountPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={Colors.secondaryText}
                />
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Yeni 6 Haneli Sayısal Şifre</Text>
            <View style={styles.inputShell}>
              <Ionicons name="keypad-outline" size={18} color={Colors.inactive} />
              <TextInput
                accessibilityLabel="Yeni 6 Haneli Sayısal Şifre"
                autoCorrect={false}
                editable={!isSubmitting}
                keyboardType="number-pad"
                maxLength={6}
                onChangeText={(text) => {
                  setPin(digitsOnly(text, 6));
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="••••••"
                placeholderTextColor={Colors.inactive}
                secureTextEntry={!showPin}
                selectionColor={Colors.active}
                style={[styles.input, styles.pinInput]}
                value={pin}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPin ? 'PIN gizle' : 'PIN göster'}
                hitSlop={10}
                onPress={() => setShowPin((prev) => !prev)}>
                <Ionicons
                  name={showPin ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={Colors.secondaryText}
                />
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>6 Haneli Şifre Doğrulama</Text>
            <View style={styles.inputShell}>
              <Ionicons name="checkmark-done-outline" size={18} color={Colors.inactive} />
              <TextInput
                accessibilityLabel="6 Haneli Şifre Doğrulama"
                autoCorrect={false}
                editable={!isSubmitting}
                keyboardType="number-pad"
                maxLength={6}
                onChangeText={(text) => {
                  setConfirmPin(digitsOnly(text, 6));
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="••••••"
                placeholderTextColor={Colors.inactive}
                secureTextEntry={!showConfirmPin}
                selectionColor={Colors.active}
                style={[styles.input, styles.pinInput]}
                value={confirmPin}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showConfirmPin ? 'Doğrulamayı gizle' : 'Doğrulamayı göster'}
                hitSlop={10}
                onPress={() => setShowConfirmPin((prev) => !prev)}>
                <Ionicons
                  name={showConfirmPin ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={Colors.secondaryText}
                />
              </Pressable>
            </View>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && !isSubmitting && styles.pressed,
              ]}>
              <Text style={styles.cancelButtonText}>Vazgeç</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => {
                void handleSubmit();
              }}
              style={({ pressed }) => [
                styles.submitButton,
                (pressed || isSubmitting) && styles.submitDisabled,
              ]}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color={Colors.background} />
              ) : (
                <Text style={styles.submitButtonText}>
                  {isUpdating ? 'Şifreyi Güncelle' : 'Şifremi Oluştur'}
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: Colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    overflow: 'hidden',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  headerIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 17,
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.softSurface,
  },
  formBody: {
    padding: 20,
    gap: 15,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 12,
    borderRadius: 13,
    backgroundColor: Colors.profile.lockedSurface,
    borderWidth: 1,
    borderColor: Colors.profile.lockedBorder,
  },
  infoNoteText: {
    flex: 1,
    color: Colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
  field: {
    gap: 6,
  },
  label: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  inputShell: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    backgroundColor: Colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 14,
  },
  pinInput: {
    letterSpacing: 3,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.profile.dangerBorder,
    backgroundColor: Colors.profile.dangerSurface,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    backgroundColor: Colors.softSurface,
  },
  cancelButtonText: {
    color: Colors.active,
    fontSize: 14,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1.4,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.active,
  },
  submitButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  submitDisabled: {
    opacity: 0.72,
  },
  pressed: {
    opacity: 0.75,
  },
});
