import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChatComposer, { type ImageSource } from './components/ChatComposer';
import ChatMessageList, { type PendingExchange } from './components/ChatMessageList';
import { getChatActions } from './chatActions';

import { Colors } from '@/constants/colors';
import {
  useChat,
  ChatRequestError,
  type ChatImageInput,
} from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

export default function ChatLayout() {
  const {
    chatId: routeChatId,
    initialMessage: routeInitialMessage,
    initialMessageId: routeInitialMessageId,
  } = useLocalSearchParams<{
    chatId?: string;
    initialMessage?: string;
    initialMessageId?: string;
  }>();
  const { chats, messagesByChatId, fetchMessages, sendMessage } = useChat();
  const { showToast } = useFeedback();

  const [activeChatId, setActiveChatId] = useState<string | null>(() =>
    typeof routeChatId === 'string' ? routeChatId : null,
  );
  const [draft, setDraft] = useState('');
  const [selectedImage, setSelectedImage] = useState<ChatImageInput | null>(null);
  const [pendingExchanges, setPendingExchanges] = useState<PendingExchange[]>([]);
  const handledInitialMessage = useRef<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isPickingImage, setIsPickingImage] = useState(false);
  const [loadingChatId, setLoadingChatId] = useState<string | null>(() =>
    typeof routeChatId === 'string' ? routeChatId : null,
  );

  useEffect(() => {
    if (typeof routeChatId !== 'string' || !routeChatId) {
      return;
    }

    void fetchMessages(routeChatId)
      .catch(() => {
        showToast('Sohbet yüklenemedi', 'Lütfen tekrar deneyin.', 'danger');
      })
      .finally(() => {
        setLoadingChatId((current) => (current === routeChatId ? null : current));
      });
  }, [fetchMessages, routeChatId, showToast]);

  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const activeMessages = activeChatId ? messagesByChatId[activeChatId] ?? [] : [];
  const activePendingExchanges = pendingExchanges.filter(
    (exchange) => exchange.chatId === activeChatId,
  );
  const showEmptyChatGradient =
    !activeChatId &&
    activeMessages.length === 0 &&
    activePendingExchanges.length === 0;

  const pickImage = async (source: ImageSource) => {
    if (isSending || isPickingImage) {
      return;
    }

    setIsPickingImage(true);
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast(
          'İzin gerekli',
          source === 'camera'
            ? 'Fotoğraf çekmek için kamera izni vermeniz gerekiyor.'
            : 'Resim seçmek için galeri izni vermeniz gerekiyor.',
          'warning',
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.85,
            });
      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      setSelectedImage({
        uri: asset.uri,
        fileName: asset.fileName ?? `chat-image-${Date.now()}.jpg`,
        mimeType: asset.mimeType ?? 'image/jpeg',
        fileSize: asset.fileSize,
      });
    } catch {
      showToast('Resim açılamadı', 'Lütfen tekrar deneyin.', 'danger');
    } finally {
      setIsPickingImage(false);
    }
  };

  const handleSend = useCallback(async (messageOverride?: string, forceNewChat = false) => {
    const message = (messageOverride ?? draft).trim();
    const image = messageOverride === undefined ? selectedImage ?? undefined : undefined;
    if ((!message && !image) || isSending) {
      return;
    }

    Keyboard.dismiss();
    const requestedChatId = forceNewChat ? null : activeChatId;
    if (forceNewChat) {
      setActiveChatId(null);
      setSelectedImage(null);
    }
    const exchangeKey = `${Date.now()}-${Math.random()}`;
    const createdAt = new Date().toISOString();
    setDraft('');
    if (image) {
      setSelectedImage(null);
    }
    setIsSending(true);
    setPendingExchanges((current) => [
      ...current,
      { key: exchangeKey, chatId: requestedChatId, userMessage: message, image, createdAt },
    ]);

    try {
      const response = await sendMessage(message, requestedChatId ?? undefined, image);
      const receivedActions = getChatActions(response.actions);
      setActiveChatId(response.chat_id);
      setPendingExchanges((current) =>
        current.map((exchange) =>
          exchange.key === exchangeKey
            ? {
                ...exchange,
                chatId: response.chat_id,
                assistantResponse: response.response,
                actions: receivedActions,
              }
            : exchange,
        ),
      );

      try {
        const fetchedMessages = await fetchMessages(response.chat_id);
        const receivedActionTypes = receivedActions.map((action) => action.type);
        const actionIsInHistory =
          receivedActionTypes.length > 0 &&
          fetchedMessages.some((historyMessage) => {
            const historyActions = getChatActions(
              historyMessage.actions?.length
                ? historyMessage.actions
                : historyMessage.content,
            );
            return historyActions.some((action) =>
              action.type !== undefined &&
              receivedActionTypes.includes(action.type),
            );
          });
        const userMessageIsInHistory =
          !!message &&
          fetchedMessages.some((historyMessage) =>
            historyMessage.role === 'user' &&
            typeof historyMessage.content === 'string' &&
            historyMessage.content.trim() === message,
          );
        setPendingExchanges((current) => {
          if (
            !receivedActions.length ||
            (actionIsInHistory && userMessageIsInHistory)
          ) {
            return current.filter((exchange) => exchange.key !== exchangeKey);
          }
          return current;
        });
      } catch {
        showToast(
          'Mesaj gönderildi',
          'Sohbet geçmişi yenilenemedi; yanıt bu ekranda tutuluyor.',
          'warning',
        );
      }
    } catch (error) {
      setPendingExchanges((current) =>
        current.filter((exchange) => exchange.key !== exchangeKey),
      );
      if (messageOverride === undefined || forceNewChat) {
        setDraft(message);
      }
      if (image) {
        setSelectedImage(image);
      }
      if (error instanceof ChatRequestError && error.status === 503) {
        showToast(
          'Şu anda yoğunluk var',
          'Modellerimiz yoğun istek alıyor. Lütfen daha sonra tekrar deneyin.',
          'warning',
        );
      } else {
        showToast('Mesaj gönderilemedi', 'Bağlantınızı kontrol edip tekrar deneyin.', 'danger');
      }
    } finally {
      setIsSending(false);
    }
  }, [
    activeChatId,
    draft,
    fetchMessages,
    isSending,
    selectedImage,
    sendMessage,
    showToast,
  ]);

  useEffect(() => {
    if (typeof routeInitialMessage !== 'string' || !routeInitialMessage.trim()) {
      return;
    }
    if (isSending) {
      return;
    }

    const messageId =
      typeof routeInitialMessageId === 'string'
        ? routeInitialMessageId
        : routeInitialMessage;
    if (handledInitialMessage.current === messageId) {
      return;
    }
    handledInitialMessage.current = messageId;
    void handleSend(routeInitialMessage, true);
  }, [handleSend, isSending, routeInitialMessage, routeInitialMessageId]);

  return (
    <View style={styles.screenRoot}>
      {showEmptyChatGradient ? (
        <View pointerEvents="none" style={styles.emptyChatGradient} />
      ) : null}
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardLayout}>
          <View style={styles.main}>
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  activeChatId
                    ? `${activeChat?.title || 'Sohbet'}, vaka detayını aç`
                    : 'Yeni sohbet'
                }
                accessibilityState={{ disabled: !activeChatId }}
                disabled={!activeChatId}
                onPress={() => {
                  if (activeChatId) {
                    router.push({
                      pathname: '/case/[chatId]',
                      params: { chatId: activeChatId },
                    });
                  }
                }}
                style={({ pressed }) => [
                  styles.headerConversation,
                  pressed && activeChatId ? styles.pressed : null,
                ]}>
                <View style={styles.headerAvatar}>
                  <Ionicons name="briefcase-outline" size={19} color={Colors.active} />
                </View>
                <Text numberOfLines={1} style={styles.headerTitle}>
                  {activeChat?.title || (activeChatId ? 'Sohbet' : 'Yeni sohbet')}
                </Text>
                {activeChatId ? (
                  <Ionicons name="chevron-forward" size={17} color={Colors.secondaryText} />
                ) : null}
              </Pressable>
            </View>

            <View style={styles.conversation}>
              <ChatMessageList
                messages={activeMessages}
                pendingExchanges={activePendingExchanges}
                isSending={isSending}
                onSubmitAction={(message) => {
                  void handleSend(message);
                }}
                isNewChat={!activeChatId}
                isLoading={
                  activeChatId !== null &&
                  loadingChatId === activeChatId &&
                  activeMessages.length === 0
                }
              />
            </View>

            <ChatComposer
              value={draft}
              isSending={isSending}
              isPickingImage={isPickingImage}
              selectedImage={selectedImage}
              onChangeText={setDraft}
              onSelectImage={(source) => {
                void pickImage(source);
              }}
              onRemoveImage={() => setSelectedImage(null)}
              onSend={() => {
                void handleSend();
              }}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  keyboardLayout: {
    flex: 1,
  },
  main: {
    flex: 1,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  emptyChatGradient: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: '58%',
    backgroundImage:
      'linear-gradient(to top, rgba(225, 205, 188, 0.78) 0%, rgba(238, 223, 208, 0.54) 38%, rgba(255, 252, 247, 0) 100%)',
  },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  backButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerConversation: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  headerAvatar: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: Colors.softSurface,
  },
  headerTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  conversation: {
    flex: 1,
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
