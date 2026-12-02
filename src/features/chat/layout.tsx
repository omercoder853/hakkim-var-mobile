import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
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

import ChatComposer from './components/ChatComposer';
import ChatMessageList, { type PendingExchange } from './components/ChatMessageList';
import ChatSidebar from './components/ChatSidebar';

import { Colors } from '@/constants/colors';
import { useChat, type Chat } from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

const WIDE_LAYOUT_BREAKPOINT = 860;

export default function ChatLayout() {
  const { width } = useWindowDimensions();
  const isWideLayout = width >= WIDE_LAYOUT_BREAKPOINT;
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

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [pendingExchanges, setPendingExchanges] = useState<PendingExchange[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [loadingChatId, setLoadingChatId] = useState<string | null>(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);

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
    setSidebarVisible(false);
  };

  const selectChat = async (chat: Chat) => {
    if (isSending) {
      return;
    }
    setActiveChatId(chat.id);
    setDraft('');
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

  const handleSend = async () => {
    const message = draft.trim();
    if (!message || isSending) {
      return;
    }

    const requestedChatId = activeChatId;
    const exchangeKey = `${Date.now()}-${Math.random()}`;
    const createdAt = new Date().toISOString();
    setDraft('');
    setIsSending(true);
    setPendingExchanges((current) => [
      ...current,
      { key: exchangeKey, chatId: requestedChatId, userMessage: message, createdAt },
    ]);

    try {
      const response = await sendMessage(message, requestedChatId ?? undefined);
      setActiveChatId(response.chat_id);
      setPendingExchanges((current) =>
        current.map((exchange) =>
          exchange.key === exchangeKey
            ? {
                ...exchange,
                chatId: response.chat_id,
                assistantResponse: response.response,
              }
            : exchange,
        ),
      );

      try {
        await fetchMessages(response.chat_id);
        setPendingExchanges((current) =>
          current.filter((exchange) => exchange.key !== exchangeKey),
        );
      } catch {
        showToast(
          'Mesaj gönderildi',
          'Sohbet geçmişi yenilenemedi; yanıt bu ekranda tutuluyor.',
          'warning',
        );
      }
    } catch {
      setPendingExchanges((current) =>
        current.filter((exchange) => exchange.key !== exchangeKey),
      );
      setDraft(message);
      showToast('Mesaj gönderilemedi', 'Bağlantınızı kontrol edip tekrar deneyin.', 'danger');
    } finally {
      setIsSending(false);
    }
  };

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
                onPress={() => setSidebarVisible(true)}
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
            onChangeText={setDraft}
            onSend={() => {
              void handleSend();
            }}
          />
        </View>
      </KeyboardAvoidingView>

      <Modal
        animationType="fade"
        onRequestClose={() => setSidebarVisible(false)}
        statusBarTranslucent
        transparent
        visible={!isWideLayout && sidebarVisible}>
        <View style={styles.drawerOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kenar çubuğunu kapat"
            onPress={() => setSidebarVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView
            edges={['top', 'bottom']}
            style={[styles.drawerPanel, { width: Math.min(width * 0.88, 360) }]}>
            <ChatSidebar
              {...sidebarProps}
              onClose={() => setSidebarVisible(false)}
            />
          </SafeAreaView>
        </View>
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
});
