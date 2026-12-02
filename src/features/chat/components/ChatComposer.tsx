import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors } from '@/constants/colors';

type ChatComposerProps = {
  value: string;
  isSending: boolean;
  onChangeText: (value: string) => void;
  onSend: () => void;
};

export default function ChatComposer({
  value,
  isSending,
  onChangeText,
  onSend,
}: ChatComposerProps) {
  const canSend = value.trim().length > 0 && !isSending;

  return (
    <View style={styles.container}>
      <View style={styles.composer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dosya ekleme yakında kullanılabilir olacak"
          disabled
          style={[styles.attachmentButton, styles.disabled]}>
          <Ionicons name="attach-outline" size={22} color={Colors.secondaryText} />
        </Pressable>
        <TextInput
          accessibilityLabel="Mesajınızı yazın"
          multiline
          maxLength={4000}
          onChangeText={onChangeText}
          onSubmitEditing={onSend}
          placeholder="Mesajınızı yazın..."
          placeholderTextColor={Colors.inactive}
          returnKeyType="send"
          style={styles.input}
          value={value}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mesajı gönder"
          disabled={!canSend}
          onPress={onSend}
          style={({ pressed }) => [
            styles.sendButton,
            !canSend && styles.sendButtonDisabled,
            pressed && canSend && styles.pressed,
          ]}>
          {isSending ? (
            <ActivityIndicator size="small" color={Colors.background} />
          ) : (
            <Ionicons name="arrow-up" size={21} color={Colors.background} />
          )}
        </Pressable>
      </View>
      <Text style={styles.disclaimer}>Yapay zekâ yanıtlarında hata olabilir. Önemli bilgileri doğrulayın.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  composer: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  attachmentButton: {
    width: 40,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.softSurface,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 42,
    paddingHorizontal: 4,
    paddingTop: 10,
    paddingBottom: 8,
    color: Colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  sendButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.active,
  },
  sendButtonDisabled: {
    backgroundColor: Colors.inactive,
  },
  disclaimer: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 10,
    lineHeight: 14,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.8,
  },
});
