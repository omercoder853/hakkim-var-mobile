import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/constants/colors';
import type {
  ChatAttachment,
  ChatContactFormAction,
  ChatFlowchartAction,
  ChatImageInput,
  ChatInputAction,
  ChatMessage,
} from '@/contextapis/ChatContext';

import ChatContactForm from './ChatContactForm';
import ChatFlowchart from './ChatFlowchart';
import ChatActionInput from './ChatActionInput';
import { getContactFormAction, getFlowchartAction, getInputAction } from '../chatActions';

export type PendingExchange = {
  key: string;
  chatId: string | null;
  userMessage: string;
  assistantResponse?: string;
  contactAction?: ChatContactFormAction;
  flowchartAction?: ChatFlowchartAction;
  image?: ChatImageInput;
  createdAt: string;
};

type ChatMessageListProps = {
  messages: ChatMessage[];
  pendingExchanges: PendingExchange[];
  inputAction: ChatInputAction | null;
  inputActionKey: number;
  isSending: boolean;
  onSubmitAction: (message: string) => void;
  isNewChat: boolean;
  isLoading: boolean;
};

function formatMessageTime(date: string) {
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return '';
  }
  return parsedDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function MessageBubble({
  role,
  content,
  createdAt,
  attachments = [],
  pendingImageUri,
  onPressImage,
}: {
  role: string;
  content: string;
  createdAt: string;
  attachments?: ChatAttachment[];
  pendingImageUri?: string;
  onPressImage: (uri: string) => void;
}) {
  const isUser = role === 'user';
  const imageUris = attachments
    .filter((attachment) => attachment.type === 'image')
    .map((attachment) => attachment.url);
  if (pendingImageUri) {
    imageUris.push(pendingImageUri);
  }

  return (
    <View style={[styles.messageRow, isUser && styles.userMessageRow]}>
      {!isUser ? (
        <View style={styles.assistantMark}>
          <Ionicons name="sparkles" size={14} color={Colors.active} />
        </View>
      ) : null}
      <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble]}>
        {imageUris.map((uri, index) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Resmi tam boyutta görüntüle"
            key={`${uri}-${index}`}
            onPress={() => onPressImage(uri)}>
            <Image source={{ uri }} resizeMode="cover" style={styles.messageImage} />
          </Pressable>
        ))}
        {content ? (
          <Text style={[styles.messageText, isUser && styles.userMessageText]}>{content}</Text>
        ) : null}
        <Text style={[styles.messageTime, isUser && styles.userMessageTime]}>
          {formatMessageTime(createdAt)}
        </Text>
      </View>
    </View>
  );
}

function ActionMessage({ message }: { message: ChatMessage }) {
  if (getInputAction(message.content)) {
    return null;
  }

  const flowchartAction = getFlowchartAction(message.content);
  if (flowchartAction) {
    return <ChatFlowchart action={flowchartAction} />;
  }

  const contactFormAction = getContactFormAction(message.content);
  if (contactFormAction) {
    return <ChatContactForm action={contactFormAction} />;
  }

  return (
    <View style={styles.unsupportedAction}>
      <Ionicons name="information-circle-outline" size={17} color={Colors.secondaryText} />
      <Text style={styles.unsupportedActionText}>
        Bu etkileşimli içerik bu sürümde görüntülenemiyor.
      </Text>
    </View>
  );
}

export default function ChatMessageList({
  messages,
  pendingExchanges,
  inputAction,
  inputActionKey,
  isSending,
  onSubmitAction,
  isNewChat,
  isLoading,
}: ChatMessageListProps) {
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [imageToPreview, setImageToPreview] = useState<string | null>(null);
  const sortedMessages = useMemo(
    () => [...messages].sort((first, second) => first.sequence - second.sequence),
    [messages],
  );

  useEffect(() => {
    if (sortedMessages.length || pendingExchanges.length) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [pendingExchanges.length, sortedMessages.length]);

  return (
    <>
      <FlatList
        ref={listRef}
        data={sortedMessages}
        keyExtractor={(message) => message.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          pendingExchanges.length ? (
            <View />
          ) : (
            <View style={styles.emptyState}>
              {isLoading ? (
                <ActivityIndicator size="small" color={Colors.active} />
              ) : (
                <View style={styles.welcomeMark}>
                  <Ionicons name="sparkles" size={22} color={Colors.active} />
                </View>
              )}
              <Text style={styles.welcomeTitle}>
                {isLoading
                  ? 'Sohbet yükleniyor...'
                  : isNewChat
                    ? 'Size nasıl yardımcı olabilirim?'
                    : 'Bu sohbette henüz mesaj yok.'}
              </Text>
              {!isLoading && isNewChat ? (
                <Text style={styles.welcomeSubtitle}>
                  Tüketici haklarınızla ilgili sorunuzu yazın, birlikte inceleyelim.
                </Text>
              ) : null}
            </View>
          )
        }
        renderItem={({ item }) =>
          item.type === 'action' ? (
            <ActionMessage message={item} />
          ) : (
            <MessageBubble
              role={item.role}
              content={typeof item.content === 'string' ? item.content : ''}
              createdAt={item.created_at}
              attachments={item.attachments}
              onPressImage={setImageToPreview}
            />
          )
        }
        ListFooterComponent={
          pendingExchanges.length || inputAction ? (
            <View>
              {pendingExchanges.length ? (
                <View style={styles.pendingContainer}>
                  {pendingExchanges.map((exchange) => (
                    <View key={exchange.key}>
                      {exchange.userMessage || exchange.image ? (
                        <MessageBubble
                          role="user"
                          content={exchange.userMessage}
                          createdAt={exchange.createdAt}
                          pendingImageUri={exchange.image?.uri}
                          onPressImage={setImageToPreview}
                        />
                      ) : null}
                      {exchange.assistantResponse ? (
                        <MessageBubble
                          role="assistant"
                          content={exchange.assistantResponse}
                          createdAt={exchange.createdAt}
                          onPressImage={setImageToPreview}
                        />
                      ) : !exchange.contactAction && !exchange.flowchartAction ? (
                        <View style={styles.thinkingRow}>
                          <View style={styles.assistantMark}>
                            <Ionicons name="sparkles" size={14} color={Colors.active} />
                          </View>
                          <ActivityIndicator size="small" color={Colors.active} />
                          <Text style={styles.thinkingText}>Yanıt hazırlanıyor</Text>
                        </View>
                      ) : null}
                      {exchange.contactAction ? (
                        <ChatContactForm
                          key={`${exchange.key}-contact-form`}
                          action={exchange.contactAction}
                        />
                      ) : null}
                      {exchange.flowchartAction ? (
                        <ChatFlowchart
                          key={`${exchange.key}-flowchart`}
                          action={exchange.flowchartAction}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}
              {inputAction ? (
                <ChatActionInput
                  key={inputActionKey}
                  action={inputAction}
                  isSending={isSending}
                  onSubmit={onSubmitAction}
                />
              ) : null}
            </View>
          ) : (
            <View />
          )
        }
      />
      <Modal
        animationType="fade"
        onRequestClose={() => setImageToPreview(null)}
        statusBarTranslucent
        transparent
        visible={imageToPreview !== null}>
        <View style={styles.imageOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Resim görüntüleyiciyi kapat"
            onPress={() => setImageToPreview(null)}
            style={StyleSheet.absoluteFill}
          />
          {imageToPreview ? (
            <Image
              source={{ uri: imageToPreview }}
              resizeMode="contain"
              style={styles.fullImage}
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            onPress={() => setImageToPreview(null)}
            style={styles.closeImageButton}>
            <Ionicons name="close" size={24} color={Colors.background} />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 20,
    paddingVertical: 60,
  },
  welcomeMark: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  welcomeTitle: {
    color: Colors.text,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    maxWidth: 360,
    marginTop: 9,
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
    marginBottom: 18,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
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
  messageBubble: {
    maxWidth: '84%',
    minWidth: 74,
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 8,
    borderRadius: 19,
  },
  assistantBubble: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 6,
    backgroundColor: Colors.surface,
  },
  userBubble: {
    borderBottomRightRadius: 6,
    backgroundColor: Colors.active,
  },
  messageText: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 23,
  },
  messageImage: {
    width: 220,
    height: 170,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
  },
  userMessageText: {
    color: Colors.background,
  },
  messageTime: {
    alignSelf: 'flex-end',
    marginTop: 5,
    color: Colors.secondaryText,
    fontSize: 10,
  },
  userMessageTime: {
    color: 'rgba(255, 252, 247, 0.72)',
  },
  pendingContainer: {
    paddingBottom: 2,
  },
  unsupportedAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 37,
    marginBottom: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  unsupportedActionText: {
    flex: 1,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 17,
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 18,
  },
  thinkingText: {
    color: Colors.secondaryText,
    fontSize: 12,
  },
  imageOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  closeImageButton: {
    position: 'absolute',
    top: 52,
    right: 20,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
});
