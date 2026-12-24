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
    marginBottom: 16,
  },
  bubble: {
    width: '100%',
  },
  title: {
    marginBottom: 8,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  field: {
    marginBottom: 8,
  },
  label: {
    marginBottom: 4,
    color: Colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    minHeight: 42,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 12,
    color: Colors.text,
    fontSize: 14,
    backgroundColor: Colors.background,
  },
  additionalInfoInput: {
    minHeight: 56,
    textAlignVertical: 'top',
  },
  submitButton: {
    minHeight: 42,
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
