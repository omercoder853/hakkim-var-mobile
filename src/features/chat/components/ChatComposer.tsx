import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import type { ChatImageInput } from '@/contextapis/ChatContext';

export type ImageSource = 'camera' | 'gallery';
type ChatComposerProps = {
  value: string;
  isSending: boolean;
  isPickingImage: boolean;
  isDisabled?: boolean;
  selectedImage: ChatImageInput | null;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onSelectImage: (source: ImageSource) => void;
  onRemoveImage: () => void;
};

export default function ChatComposer({
  value,
  isSending,
  isPickingImage,
  isDisabled = false,
  selectedImage,
  onChangeText,
  onSend,
  onSelectImage,
  onRemoveImage,
}: ChatComposerProps) {
  const [sourcePickerVisible, setSourcePickerVisible] = useState(false);
  const canSend =
    (value.trim().length > 0 || selectedImage !== null) && !isSending && !isDisabled;

  return (
    <View style={styles.container}>
      <View style={styles.composer}>
        {selectedImage ? (
          <View style={styles.imagePreview}>
            <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Resmi mesajdan kaldır"
              onPress={onRemoveImage}
              style={styles.removeImageButton}>
              <Ionicons name="close" size={17} color={Colors.background} />
            </Pressable>
          </View>
        ) : null}
        <View style={styles.inputRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Resim ekle"
            disabled={isSending || isPickingImage || isDisabled}
            onPress={() => setSourcePickerVisible(true)}
            style={({ pressed }) => [
              styles.attachmentButton,
              isDisabled && styles.disabled,
              pressed && !isDisabled && styles.pressed,
            ]}>
            {isPickingImage ? (
              <ActivityIndicator size="small" color={Colors.active} />
            ) : (
              <Ionicons name="attach-outline" size={22} color={Colors.active} />
            )}
          </Pressable>
          <TextInput
            accessibilityLabel="Mesajınızı yazın"
            editable={!isDisabled}
            multiline
            maxLength={4000}
            onChangeText={onChangeText}
            onSubmitEditing={onSend}
            placeholder={isDisabled ? 'Önce istenen bilgileri gönderin' : 'Mesajınızı yazın...'}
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
      </View>
      <Text style={styles.disclaimer}>Yapay zekâ yanıtlarında hata olabilir. Önemli bilgileri doğrulayın.</Text>
      <Modal
        animationType="fade"
        onRequestClose={() => setSourcePickerVisible(false)}
        transparent
        visible={sourcePickerVisible}>
        <View style={styles.sourceOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            onPress={() => setSourcePickerVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sourceSheet}>
            <Text style={styles.sourceTitle}>Resim ekle</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSourcePickerVisible(false);
                onSelectImage('camera');
              }}
              style={styles.sourceOption}>
              <Ionicons name="camera-outline" size={21} color={Colors.active} />
              <Text style={styles.sourceOptionText}>Kamerayla fotoğraf çek</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSourcePickerVisible(false);
                onSelectImage('gallery');
              }}
              style={styles.sourceOption}>
              <Ionicons name="images-outline" size={21} color={Colors.active} />
              <Text style={styles.sourceOptionText}>Galeriden seç</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSourcePickerVisible(false)}
              style={styles.cancelOption}>
              <Text style={styles.cancelText}>Vazgeç</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    padding: 8,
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
  inputRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  attachmentButton: {
    width: 40,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.softSurface,
  },
  imagePreview: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  previewImage: {
    width: 112,
    height: 92,
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  removeImageButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: 'rgba(36, 27, 21, 0.78)',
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
  disabled: {
    opacity: 0.5,
  },
  disclaimer: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 10,
    lineHeight: 14,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  sourceOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.overlay,
  },
  sourceSheet: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: Colors.background,
  },
  sourceTitle: {
    marginBottom: 10,
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  sourceOption: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  sourceOptionText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  cancelOption: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  cancelText: {
    color: Colors.secondaryText,
    fontSize: 14,
    fontWeight: '600',
  },
});
