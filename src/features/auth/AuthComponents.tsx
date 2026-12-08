import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';

type AuthFieldProps = TextInputProps & {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  trailing?: ReactNode;
};

type AuthShellProps = {
  title: string;
  subtitle: string;
  prompt: string;
  actionLabel: string;
  onAction: () => void;
  children: ReactNode;
};

export function AuthShell({
  title,
  subtitle,
  prompt,
  actionLabel,
  onAction,
  children,
}: AuthShellProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.brand}>
              <View style={styles.brandMark}>
                <Ionicons name="shield-checkmark" size={27} color={Colors.background} />
              </View>
              <Text style={styles.brandName}>Hakkım Var</Text>
              <Text style={styles.brandCaption}>Haklarınız için yanınızda</Text>
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>
            </View>

            {children}

            <View style={styles.switchPrompt}>
              <Text style={styles.switchText}>{prompt}</Text>
              <Pressable
                accessibilityRole="link"
                onPress={onAction}
                hitSlop={8}>
                <Text style={styles.switchAction}>{actionLabel}</Text>
              </Pressable>
            </View>

            <View style={styles.privacyNote}>
              <Ionicons name="lock-closed-outline" size={14} color={Colors.secondaryText} />
              <Text style={styles.privacyText}>Bilgileriniz güvenle saklanır.</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AuthField({ label, icon, trailing, ...inputProps }: AuthFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputShell}>
        <Ionicons name={icon} size={19} color={Colors.inactive} />
        <TextInput
          accessibilityLabel={label}
          autoCorrect={false}
          placeholderTextColor={Colors.inactive}
          selectionColor={Colors.active}
          style={styles.input}
          {...inputProps}
        />
        {trailing}
      </View>
    </View>
  );
}

export function AuthPasswordField({
  isNewPassword = false,
  ...props
}: Omit<AuthFieldProps, 'icon' | 'trailing' | 'secureTextEntry'> & {
  isNewPassword?: boolean;
}) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <AuthField
      {...props}
      icon="lock-closed-outline"
      textContentType={isNewPassword ? 'newPassword' : 'password'}
      autoComplete={isNewPassword ? 'new-password' : 'current-password'}
      secureTextEntry={!isVisible}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isVisible ? 'Şifreyi gizle' : 'Şifreyi göster'}
          hitSlop={10}
          onPress={() => setIsVisible((visible) => !visible)}>
          <Ionicons
            name={isVisible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={Colors.secondaryText}
          />
        </Pressable>
      }
    />
  );
}

export function AuthError({ message }: { message: string }) {
  return (
    <View style={styles.errorBox} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function AuthSubmitButton({
  label,
  isSubmitting,
  onPress,
}: {
  label: string;
  isSubmitting: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isSubmitting}
      onPress={onPress}
      style={({ pressed }) => [
        styles.submitButton,
        (pressed || isSubmitting) && styles.submitButtonPressed,
      ]}>
      {isSubmitting ? (
        <ActivityIndicator color={Colors.background} />
      ) : (
        <Text style={styles.submitButtonText}>{label}</Text>
      )}
    </Pressable>
  );
}

export const authFormStyles = StyleSheet.create({
  form: {
    gap: 18,
  },
  genderField: {
    gap: 8,
  },
  genderLabel: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  genderOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genderOption: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
  },
  genderOptionSelected: {
    borderColor: Colors.active,
    backgroundColor: Colors.active,
  },
  genderOptionText: {
    color: Colors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  genderOptionTextSelected: {
    color: Colors.background,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 26,
  },
  brand: {
    alignItems: 'center',
    marginBottom: 38,
  },
  brandMark: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: Colors.active,
    marginBottom: 11,
  },
  brandName: {
    color: Colors.active,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  brandCaption: {
    color: Colors.secondaryText,
    fontSize: 13,
    marginTop: 4,
  },
  heading: {
    marginBottom: 25,
  },
  title: {
    color: Colors.text,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.secondaryText,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 7,
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  inputShell: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    color: Colors.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: 12,
    backgroundColor: Colors.novaGroup.background,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  submitButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.active,
    marginTop: 3,
  },
  submitButtonPressed: {
    opacity: 0.78,
  },
  submitButtonText: {
    color: Colors.background,
    fontSize: 16,
    fontWeight: '700',
  },
  switchPrompt: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 25,
  },
  switchText: {
    color: Colors.secondaryText,
    fontSize: 14,
  },
  switchAction: {
    color: Colors.active,
    fontSize: 14,
    fontWeight: '700',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 26,
  },
  privacyText: {
    color: Colors.secondaryText,
    fontSize: 12,
  },
});
