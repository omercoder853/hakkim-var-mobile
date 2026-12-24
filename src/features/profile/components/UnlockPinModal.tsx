import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { verifyPersonalInfoPin } from '@/features/profile/services/sensitiveProfileStorage';
import { digitsOnly } from '@/features/profile/utils/personalInfoValidation';

type UnlockPinModalProps = {
  visible: boolean;
  userId: string;
  onClose: () => void;
  onUnlocked: () => void;
  onForgotPin: () => void;
  presentation?: 'modal' | 'overlay';
};

const PIN_SLOTS = [0, 1, 2, 3, 4, 5];

export function UnlockPinModal({
  visible,
  userId,
  onClose,
  onUnlocked,
  onForgotPin,
  presentation = 'modal',
}: UnlockPinModalProps) {
  const [isVerifying, setIsVerifying] = useState(false);
  const content = visible ? (
    <UnlockPinModalContent
      inlinePresentation={presentation === 'overlay'}
      isVerifying={isVerifying}
      onClose={onClose}
      onForgotPin={onForgotPin}
      onUnlocked={onUnlocked}
      onVerifyingChange={setIsVerifying}
      userId={userId}
    />
  ) : null;

  if (presentation === 'overlay') {
    return content;
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => {
        if (!isVerifying) onClose();
      }}
      statusBarTranslucent
      transparent
      visible={visible}>
      {content}
    </Modal>
  );
}

function UnlockPinModalContent({
  userId,
  inlinePresentation,
  isVerifying,
  onVerifyingChange,
  onClose,
  onUnlocked,
  onForgotPin,
}: {
  userId: string;
  inlinePresentation: boolean;
  isVerifying: boolean;
  onVerifyingChange: (verifying: boolean) => void;
  onClose: () => void;
  onUnlocked: () => void;
  onForgotPin: () => void;
}) {
  const [pin, setPin] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 140);

    return () => clearTimeout(focusTimer);
  }, []);

  const verifyPin = async (candidate: string) => {
    if (isVerifying || candidate.length !== 6) {
      return;
    }

    onVerifyingChange(true);
    setErrorMessage(null);

    try {
      const matched = await verifyPersonalInfoPin(userId, candidate);
      if (matched) {
        onUnlocked();
        return;
      }

      setErrorMessage('Girdiğiniz 6 haneli şifre hatalı. Lütfen tekrar deneyin.');
      setPin('');
      setTimeout(() => inputRef.current?.focus(), 60);
    } catch {
      setErrorMessage('Şifre doğrulanırken bir hata oluştu.');
    } finally {
      onVerifyingChange(false);
    }
  };

  const handlePinChange = (value: string) => {
    const cleaned = digitsOnly(value, 6);
    setPin(cleaned);
    if (errorMessage) {
      setErrorMessage(null);
    }
    if (cleaned.length === 6) {
      void verifyPin(cleaned);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[
        styles.overlay,
        inlinePresentation ? styles.inlineOverlay : null,
      ]}>
      <Pressable
        disabled={isVerifying}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.lockBadge}>
            <Ionicons name="lock-closed" size={22} color={Colors.active} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            disabled={isVerifying}
            hitSlop={10}
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
            <Ionicons name="close" size={20} color={Colors.secondaryText} />
          </Pressable>
        </View>

        <Text style={styles.title}>Gizli Bilgilerin Kilidini Aç</Text>
        <Text style={styles.subtitle}>
          Bu alana erişmek için 6 haneli gizli bilgi şifrenizi girin.
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="6 haneli şifre giriş alanı"
          onPress={() => inputRef.current?.focus()}
          style={styles.pinSlotsContainer}>
          {PIN_SLOTS.map((slotIndex) => {
            const isFilled = slotIndex < pin.length;
            const isCurrent = slotIndex === pin.length && pin.length < 6;
            return (
              <View
                key={slotIndex}
                style={[
                  styles.pinSlot,
                  isFilled && styles.pinSlotFilled,
                  isCurrent && styles.pinSlotActive,
                  errorMessage ? styles.pinSlotError : null,
                ]}>
                {isFilled ? <View style={styles.pinDot} /> : null}
              </View>
            );
          })}

          <TextInput
            ref={inputRef}
            accessibilityLabel="6 Haneli Gizli Bilgi Şifresi"
            autoCorrect={false}
            caretHidden
            editable={!isVerifying}
            keyboardType="number-pad"
            maxLength={6}
            onChangeText={handlePinChange}
            style={styles.hiddenInput}
            value={pin}
          />
        </Pressable>

        {errorMessage ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isVerifying || pin.length < 6}
          onPress={() => {
            void verifyPin(pin);
          }}
          style={({ pressed }) => [
            styles.unlockButton,
            (pin.length < 6 || isVerifying) && styles.unlockButtonDisabled,
            pressed && pin.length === 6 && !isVerifying && styles.pressed,
          ]}>
          {isVerifying ? (
            <ActivityIndicator size="small" color={Colors.background} />
          ) : (
            <>
              <Ionicons name="lock-open-outline" size={18} color={Colors.background} />
              <Text style={styles.unlockButtonText}>Kilidi Aç</Text>
            </>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isVerifying}
          hitSlop={8}
          onPress={onForgotPin}
          style={({ pressed }) => [styles.forgotButton, pressed && styles.pressed]}>
          <Text style={styles.forgotText}>Şifremi unuttum · Hesabım&apos;dan yenile</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
    backgroundColor: Colors.overlay,
  },
  inlineOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
    elevation: 100,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    padding: 22,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  lockBadge: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.profile.lockedBadgeBg,
  },
  closeButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: Colors.softSurface,
  },
  title: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 5,
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  pinSlotsContainer: {
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 20,
    marginBottom: 14,
  },
  pinSlot: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  pinSlotActive: {
    borderColor: Colors.active,
    backgroundColor: Colors.profile.lockedSurface,
  },
  pinSlotFilled: {
    borderColor: Colors.active,
  },
  pinSlotError: {
    borderColor: Colors.danger,
  },
  pinDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.active,
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.015,
    color: 'transparent',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.profile.dangerBorder,
    backgroundColor: Colors.profile.dangerSurface,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  unlockButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    borderRadius: 14,
    backgroundColor: Colors.active,
  },
  unlockButtonDisabled: {
    opacity: 0.5,
  },
  unlockButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  forgotButton: {
    alignSelf: 'center',
    marginTop: 14,
    paddingVertical: 4,
  },
  forgotText: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
