import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChatComposer, { type ImageSource } from './components/ChatComposer';
import ChatMessageList, { type PendingExchange } from './components/ChatMessageList';
import ChatSidebar from './components/ChatSidebar';
import { getContactFormAction, getFlowchartAction, getInputAction } from './chatActions';

import { Colors } from '@/constants/colors';
import {
  useChat,
  ChatRequestError,
  type Chat,
  type ChatImageInput,
  type ChatInputAction,
} from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

const WIDE_LAYOUT_BREAKPOINT = 860;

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
  const { width } = useWindowDimensions();
  const isWideLayout = width >= WIDE_LAYOUT_BREAKPOINT;
  const drawerWidth = Math.min(width * 0.88, 360);
  const {
    chats,
    messagesByChatId,
    fetchMessages,
    sendMessage,
    deleteChat,
  } = useChat();
  const {
    hideAlert,
    setAlertLoading,
    showAlert,
    showToast,
  } = useFeedback();

  const [activeChatId, setActiveChatId] = useState<string | null>(() =>
    typeof routeChatId === 'string' ? routeChatId : null,
  );
  const [draft, setDraft] = useState('');
  const [inputAction, setInputAction] = useState<ChatInputAction | null>(null);
  const [inputActionKey, setInputActionKey] = useState(0);
  const [selectedImage, setSelectedImage] = useState<ChatImageInput | null>(null);
  const [pendingExchanges, setPendingExchanges] = useState<PendingExchange[]>([]);
  const handledInitialMessage = useRef<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isPickingImage, setIsPickingImage] = useState(false);
  const [loadingChatId, setLoadingChatId] = useState<string | null>(() =>
    typeof routeChatId === 'string' ? routeChatId : null,
  );
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerAnimation] = useState(() => new Animated.Value(-drawerWidth));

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

  useEffect(() => {
    if (!drawerMounted) {
      drawerAnimation.setValue(-drawerWidth);
      return;
    }

    const animation = Animated.timing(drawerAnimation, {
      toValue: sidebarVisible ? 0 : -drawerWidth,
      duration: sidebarVisible ? 520 : 220,
      easing: sidebarVisible
        ? Easing.bezier(0.16, 1, 0.3, 1)
        : Easing.in(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !sidebarVisible) {
        setDrawerMounted(false);
      }
    });
    return () => animation.stop();
  }, [drawerAnimation, drawerMounted, drawerWidth, sidebarVisible]);

  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const activeMessages = activeChatId ? messagesByChatId[activeChatId] ?? [] : [];
  const activePendingExchanges = pendingExchanges.filter(
    (exchange) => exchange.chatId === activeChatId,
  );

  const startNewChat = () => {
    if (isSending) {
      return;
    }
    setActiveChatId(null);
    setDraft('');
    setInputAction(null);
    setSelectedImage(null);
    setSidebarVisible(false);
  };

  const selectChat = async (chat: Chat) => {
    if (isSending) {
      return;
    }
    setActiveChatId(chat.id);
    setDraft('');
    setInputAction(null);
    setSelectedImage(null);
    setSidebarVisible(false);
    setLoadingChatId(chat.id);

    try {
      await fetchMessages(chat.id);
    } catch {
      showToast('Sohbet yüklenemedi', 'Lütfen tekrar deneyin.', 'danger');
    } finally {
      setLoadingChatId((current) => (current === chat.id ? null : current));
    }
  };

  const confirmDeleteChat = (chat: Chat) => {
    const handleDelete = async () => {
      setAlertLoading(true);
      try {
        await deleteChat(chat.id);
        hideAlert();
        setPendingExchanges((current) =>
          current.filter((exchange) => exchange.chatId !== chat.id),
        );
        if (activeChatId === chat.id) {
          setActiveChatId(null);
          setDraft('');
          setInputAction(null);
          setSelectedImage(null);
        }
        showToast('Sohbet silindi', 'Sohbet geçmişiniz kaldırıldı.', 'success');
      } catch {
        hideAlert();
        showToast('Sohbet silinemedi', 'Lütfen tekrar deneyin.', 'danger');
      }
    };

    showAlert('Sohbet silinsin mi?', 'Bu sohbet ve mesajları kalıcı olarak silinecek.', [
      { text: 'Vazgeç', action: hideAlert, style: 'cancel' },
      { text: 'Sohbeti sil', action: handleDelete, style: 'danger', needLoading: true },
    ]);
  };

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

    const requestedChatId = forceNewChat ? null : activeChatId;
    if (forceNewChat) {
      setActiveChatId(null);
      setInputAction(null);
      setSelectedImage(null);
    }
    const exchangeKey = `${Date.now()}-${Math.random()}`;
    const createdAt = new Date().toISOString();
    setDraft('');
    setIsSending(true);
    setPendingExchanges((current) => [
      ...current,
      { key: exchangeKey, chatId: requestedChatId, userMessage: message, image, createdAt },
    ]);

    try {
      const response = await sendMessage(message, requestedChatId ?? undefined, image);
      setSelectedImage(null);
      const receivedInputAction = getInputAction(response.action);
      const receivedContactAction = getContactFormAction(response.action);
      const receivedFlowchartAction = getFlowchartAction(response.action);
      if (response.action?.type === 'input' && !receivedInputAction) {
        showToast(
          'Ek bilgiler alınamadı',
          'İstenen bilgi alanları geçersiz olduğu için normal sohbete devam edebilirsiniz.',
          'warning',
        );
      }
      if (response.action?.type === 'contact_form' && !receivedContactAction) {
        showToast(
          'İletişim taslağı açılamadı',
          'İletişim bilgileri geçersiz olduğu için taslak gösterilemiyor.',
          'warning',
        );
      }
      if (response.action?.type === 'flowchart' && !receivedFlowchartAction) {
        showToast(
          'Akış şeması açılamadı',
          'Adım bilgileri geçersiz olduğu için şema gösterilemiyor.',
          'warning',
        );
      }
      setInputAction(receivedInputAction);
      if (receivedInputAction) {
        setInputActionKey((current) => current + 1);
      }
      setActiveChatId(response.chat_id);
      setPendingExchanges((current) =>
        current.map((exchange) =>
          exchange.key === exchangeKey
            ? {
                ...exchange,
                chatId: response.chat_id,
                assistantResponse: response.response,
                contactAction: receivedContactAction ?? undefined,
                flowchartAction: receivedFlowchartAction ?? undefined,
              }
            : exchange,
        ),
      );

      try {
        const fetchedMessages = await fetchMessages(response.chat_id);
        const actionIsInHistory =
          response.action !== null &&
          response.action !== undefined &&
          fetchedMessages.some(
            (message) =>
              message.type === 'action' &&
              typeof message.content !== 'string' &&
              message.content.type === response.action?.type,
          );
        setPendingExchanges((current) => {
          if (
            actionIsInHistory ||
            (!receivedContactAction && !receivedFlowchartAction)
          ) {
            return current.filter((exchange) => exchange.key !== exchangeKey);
          }
          return current.map((exchange) =>
            exchange.key === exchangeKey
              ? {
                  ...exchange,
                  userMessage: '',
                  assistantResponse: undefined,
                  image: undefined,
                  contactAction: receivedContactAction ?? undefined,
                  flowchartAction: receivedFlowchartAction ?? undefined,
                }
              : exchange,
          );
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

  const sidebarProps = {
    chats,
    activeChatId,
    disabled: isSending,
    onSelectChat: (chat: Chat) => {
      void selectChat(chat);
    },
    onNewChat: startNewChat,
    onDeleteChat: confirmDeleteChat,
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardLayout}>
        {isWideLayout ? (
          <View style={styles.wideSidebar}>
            <ChatSidebar {...sidebarProps} />
          </View>
        ) : null}

        <View style={styles.main}>
          <View style={styles.header}>
            {!isWideLayout ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sohbet geçmişini aç"
                onPress={() => {
                  drawerAnimation.setValue(-drawerWidth);
                  setDrawerMounted(true);
                  setSidebarVisible(true);
                }}
                style={styles.headerIconButton}>
                <Ionicons name="menu-outline" size={23} color={Colors.active} />
              </Pressable>
            ) : null}
            <View style={styles.headerCopy}>
              <Text numberOfLines={1} style={styles.headerTitle}>
                {activeChat?.title || 'Hakkım Var'}
              </Text>
              <Text numberOfLines={1} style={styles.headerSubtitle}>
                {activeChat ? 'Sohbet geçmişiniz' : 'Tüketici hakları asistanınız'}
              </Text>
            </View>
            {!isWideLayout ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Yeni sohbet başlat"
                onPress={startNewChat}
                style={styles.headerIconButton}>
                <Ionicons name="create-outline" size={21} color={Colors.active} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.conversation}>
            <ChatMessageList
              messages={activeMessages}
              pendingExchanges={activePendingExchanges}
              inputAction={inputAction}
              inputActionKey={inputActionKey}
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
            isDisabled={inputAction !== null}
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

      <Modal
        animationType="none"
        onRequestClose={() => setSidebarVisible(false)}
        statusBarTranslucent
        transparent
        visible={!isWideLayout && drawerMounted}>
        <Animated.View
          style={[
            styles.drawerOverlay,
            {
              opacity: drawerAnimation.interpolate({
                inputRange: [-drawerWidth, 0],
                outputRange: [0, 1],
                extrapolate: 'clamp',
              }),
            },
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kenar çubuğunu kapat"
            onPress={() => setSidebarVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            style={[
              styles.drawerPanel,
              { width: drawerWidth, transform: [{ translateX: drawerAnimation }] },
            ]}>
            <SafeAreaView edges={['top', 'bottom']} style={styles.drawerSafeArea}>
              <ChatSidebar {...sidebarProps} onClose={() => setSidebarVisible(false)} />
            </SafeAreaView>
          </Animated.View>
        </Animated.View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  wideSidebar: {
    width: 292,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: Colors.softBorder,
  },
  main: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  headerIconButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderRadius: 14,
    backgroundColor: Colors.softSurface,
  },
  headerCopy: {
    flex: 1,
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  headerSubtitle: {
    marginTop: 3,
    color: Colors.secondaryText,
    fontSize: 11,
  },
  conversation: {
    flex: 1,
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.overlay,
  },
  drawerPanel: {
    height: '100%',
    backgroundColor: Colors.softSurface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 5, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 12,
  },
  drawerSafeArea: {
    flex: 1,
  },
});
