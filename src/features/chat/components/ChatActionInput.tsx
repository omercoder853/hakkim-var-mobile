import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors } from '@/constants/colors';
import type { ChatInputAction } from '@/contextapis/ChatContext';

type ChatActionInputProps = {
  action: ChatInputAction;
  isSending: boolean;
  onSubmit: (message: string) => void;
};

export default function ChatActionInput({
  action,
  isSending,
  onSubmit,
}: ChatActionInputProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(action.fields.map((field) => [field.name, ''])),
  );
  const [additionalInfo, setAdditionalInfo] = useState('');
  const fieldsAreComplete = action.fields.every((field) => values[field.name]?.trim());

  const handleSubmit = () => {
    if (!fieldsAreComplete || isSending) {
      return;
    }

    const message = action.fields
      .map((field) => `${field.label}: ${values[field.name].trim()}`)
      .concat(additionalInfo.trim() ? [additionalInfo.trim()] : [])
      .join('\n');
    onSubmit(message);
  };

  return (
    <View style={styles.row}>
      <View style={styles.assistantMark}>
        <Ionicons name="sparkles" size={14} color={Colors.active} />
      </View>
      <View style={styles.bubble}>
        <Text style={styles.title}>Lütfen aşağıdaki bilgileri paylaşın</Text>
        {action.fields.map((field) => (
          <View key={field.name} style={styles.field}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              accessibilityLabel={field.label}
              editable={!isSending}
              onChangeText={(value) =>
                setValues((current) => ({ ...current, [field.name]: value }))
              }
              placeholder={field.placeholder}
              placeholderTextColor={Colors.inactive}
              style={styles.input}
              value={values[field.name] ?? ''}
            />
          </View>
        ))}
        <View style={styles.field}>
          <Text style={styles.label}>Eklemek istedikleriniz</Text>
          <TextInput
            accessibilityLabel="Eklemek istedikleriniz"
            editable={!isSending}
            multiline
            onChangeText={setAdditionalInfo}
            placeholder="İsterseniz ek bilgi yazabilirsiniz"
            placeholderTextColor={Colors.inactive}
            style={[styles.input, styles.additionalInfoInput]}
            value={additionalInfo}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bilgileri gönder"
          disabled={!fieldsAreComplete || isSending}
          onPress={handleSubmit}
          style={({ pressed }) => [
            styles.submitButton,
            (!fieldsAreComplete || isSending) && styles.submitButtonDisabled,
            pressed && fieldsAreComplete && !isSending && styles.pressed,
          ]}>
          {isSending ? (
            <ActivityIndicator size="small" color={Colors.background} />
          ) : (
            <Text style={styles.submitButtonText}>Gönder</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
    marginBottom: 18,
  },
  assistantMark: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  bubble: {
    flex: 1,
    maxWidth: '90%',
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 6,
    borderRadius: 19,
    backgroundColor: Colors.surface,
  },
  title: {
    marginBottom: 12,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  field: {
    marginBottom: 12,
  },
  label: {
    marginBottom: 6,
    color: Colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 12,
    color: Colors.text,
    fontSize: 14,
    backgroundColor: Colors.background,
  },
  additionalInfoInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  submitButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    borderRadius: 13,
    backgroundColor: Colors.active,
  },
  submitButtonDisabled: {
    backgroundColor: Colors.inactive,
  },
  submitButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
