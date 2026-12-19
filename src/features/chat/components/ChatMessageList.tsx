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
import Markdown from 'react-native-markdown-display';

import { Colors } from '@/constants/colors';
import type {
  ChatAction,
  ChatAttachment,
  ChatCaseStrengthReference,
  ChatImageInput,
  ChatMessage,
} from '@/contextapis/ChatContext';

import ChatCaseStrength from './ChatCaseStrength';
import ChatContactForm from './ChatContactForm';
import ChatFlowchart from './ChatFlowchart';
import ChatActionInput from './ChatActionInput';
import ChatPetitionDraft from './ChatPetitionDraft';
import {
  getChatActions,
  getCaseStrengthAction,
  getContactFormAction,
  getFlowchartAction,
  getInputAction,
  getPetitionDraftAction,
} from '../chatActions';

export type PendingExchange = {
  key: string;
  chatId: string | null;
  userMessage: string;
  assistantResponse?: string;
  actions?: ChatAction[];
  image?: ChatImageInput;
  createdAt: string;
};

type ChatMessageListProps = {
  messages: ChatMessage[];
  pendingExchanges: PendingExchange[];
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
    <View
      style={[
        styles.messageRow,
        isUser ? styles.userMessageRow : styles.assistantMessageRow,
      ]}>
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
          <Markdown
            style={isUser ? userMarkdownStyle : assistantMarkdownStyle}>
            {content}
          </Markdown>
        ) : null}
        <Text style={[styles.messageTime, isUser && styles.userMessageTime]}>
          {formatMessageTime(createdAt)}
        </Text>
      </View>
    </View>
  );
}

function ActionCard({
  action,
  isSending,
  onSubmit,
  onPressReference,
}: {
  action: ChatAction;
  isSending: boolean;
  onSubmit: (message: string) => void;
  onPressReference: (reference: ChatCaseStrengthReference) => void;
}) {
  const inputAction = getInputAction(action);
  if (inputAction) {
    return (
      <ChatActionInput
        action={inputAction}
        isSending={isSending}
        onSubmit={onSubmit}
      />
    );
  }

  const flowchartAction = getFlowchartAction(action);
  if (flowchartAction) {
    return <ChatFlowchart action={flowchartAction} />;
  }

  const contactFormAction = getContactFormAction(action);
  if (contactFormAction) {
    return <ChatContactForm action={contactFormAction} />;
  }

  const petitionDraftAction = getPetitionDraftAction(action);
  if (petitionDraftAction) {
    return <ChatPetitionDraft action={petitionDraftAction} />;
  }

  const caseStrengthAction = getCaseStrengthAction(action);
  if (caseStrengthAction) {
    return (
      <ChatCaseStrength
        action={caseStrengthAction}
        onPressReference={onPressReference}
      />
    );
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

function ActionMessage({
  message,
  isSending,
  onSubmit,
  onPressReference,
}: {
  message: ChatMessage;
  isSending: boolean;
  onSubmit: (message: string) => void;
  onPressReference: (reference: ChatCaseStrengthReference) => void;
}) {
  const actions = getChatActions(
    message.actions?.length ? message.actions : message.content,
  );
  if (!actions.length) {
    return (
      <View style={styles.unsupportedAction}>
        <Ionicons name="information-circle-outline" size={17} color={Colors.secondaryText} />
        <Text style={styles.unsupportedActionText}>
          Bu etkileşimli içerik bu sürümde görüntülenemiyor.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.actionList}>
      {actions.map((action, index) => (
        <ActionCard
          key={`${message.id}-${action.type}-${index}`}
          action={action}
          isSending={isSending}
          onSubmit={onSubmit}
          onPressReference={onPressReference}
        />
      ))}
    </View>
  );
}

export default function ChatMessageList({
  messages,
  pendingExchanges,
  isSending,
  onSubmitAction,
  isNewChat,
  isLoading,
}: ChatMessageListProps) {
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [imageToPreview, setImageToPreview] = useState<{
    uri: string;
    name?: string;
  } | null>(null);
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
        renderItem={({ item }) => {
          const itemActions = getChatActions(
            item.actions?.length ? item.actions : item.content,
          );
          return item.type === 'action' || itemActions.length ? (
            <ActionMessage
              message={item}
              isSending={isSending}
              onSubmit={onSubmitAction}
              onPressReference={(reference) =>
                setImageToPreview({ uri: reference.url, name: reference.name })
              }
            />
          ) : (
            <MessageBubble
              role={item.role}
              content={typeof item.content === 'string' ? item.content : ''}
              createdAt={item.created_at}
              attachments={item.attachments}
              onPressImage={(uri) => setImageToPreview({ uri })}
            />
          );
        }
        }
        ListFooterComponent={
          pendingExchanges.length ? (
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
                          onPressImage={(uri) => setImageToPreview({ uri })}
                        />
                      ) : null}
                      {exchange.assistantResponse ? (
                        <MessageBubble
                          role="assistant"
                          content={exchange.assistantResponse}
                          createdAt={exchange.createdAt}
                          onPressImage={(uri) => setImageToPreview({ uri })}
                        />
                      ) : !exchange.actions?.length ? (
                        <View style={styles.thinkingRow}>
                          <View style={styles.assistantMark}>
                            <Ionicons name="sparkles" size={14} color={Colors.active} />
                          </View>
                          <ActivityIndicator size="small" color={Colors.active} />
                          <Text style={styles.thinkingText}>Yanıt hazırlanıyor</Text>
                        </View>
                      ) : null}
                      {exchange.actions?.length ? (
                        <View style={styles.actionList}>
                          {exchange.actions.map((action, index) => (
                            <ActionCard
                              key={`${exchange.key}-${action.type}-${index}`}
                              action={action}
                              isSending={isSending}
                              onSubmit={onSubmitAction}
                              onPressReference={(reference) =>
                                setImageToPreview({ uri: reference.url, name: reference.name })
                              }
                            />
                          ))}
                        </View>
                      ) : null}
                    </View>
                  ))}
                </View>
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
              source={{ uri: imageToPreview.uri }}
              resizeMode="contain"
              style={styles.fullImage}
            />
          ) : null}
          {imageToPreview?.name ? (
            <View style={styles.imageCaption}>
              <Text numberOfLines={1} style={styles.imageCaptionText}>
                {imageToPreview.name}
              </Text>
            </View>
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

const assistantMarkdownStyle = {
  body: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 23,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 6,
  },
  strong: {
    fontWeight: '700',
  },
  em: {
    fontStyle: 'italic',
  },
  link: {
    color: Colors.active,
  },
  code_inline: {
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: Colors.softSurface,
  },
  fence: {
    borderRadius: 8,
    backgroundColor: Colors.softSurface,
  },
  code_block: {
    borderRadius: 8,
    backgroundColor: Colors.softSurface,
  },
  blockquote: {
    borderLeftWidth: 3,
    marginVertical:4,
    borderLeftColor: Colors.border,
    backgroundColor: Colors.softSurface,
    borderRadius:5,
    paddingVertical:5
  },
  bullet_list: { 
    marginBottom: 6 
  }, 
  ordered_list: { 
    marginBottom: 6 
  },
  list_item: { 
    marginBottom: 3
  }
};

const userMarkdownStyle = {
  body: {
    color: Colors.background,
    fontSize: 15,
    lineHeight: 23,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 6,
  },
  strong: {
    fontWeight: '700',
  },
  em: {
    fontStyle: 'italic',
  },
  link: {
    color: Colors.background,
    textDecorationLine: 'underline',
  },
  code_inline: {
    color: Colors.background,
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 252, 247, 0.16)',
  },
  fence: {
    borderRadius: 8,
    backgroundColor: 'rgba(255, 252, 247, 0.16)',
  },
  code_block: {
    borderRadius: 8,
    backgroundColor: 'rgba(255, 252, 247, 0.16)',
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: 'rgba(255, 252, 247, 0.55)',
    backgroundColor: 'rgba(255, 252, 247, 0.10)',
  },
  bullet_list: { 
    marginBottom: 6 
  }, 
  ordered_list: { 
    marginBottom: 6 
  },
  list_item: { 
    marginBottom: 3
  }

};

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
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  userMessageRow: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  assistantMessageRow: {
    alignSelf: 'stretch',
  },
  assistantMark: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  messageBubble: {
    maxWidth: '92%',
    minWidth: 74,
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 8,
    borderRadius: 19,
  },
  assistantBubble: {
    maxWidth: '92%',
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 6,
    backgroundColor: Colors.surface,
  },
  userBubble: {
    maxWidth: '84%',
    borderBottomRightRadius: 6,
    backgroundColor: Colors.active,
  },
  messageImage: {
    width: 220,
    height: 170,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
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
  actionList: {
    gap: 10,
  },
  unsupportedAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  imageCaption: {
    position: 'absolute',
    right: 68,
    bottom: 34,
    left: 20,
    alignItems: 'center',
  },
  imageCaptionText: {
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    overflow: 'hidden',
    borderRadius: 12,
    color: Colors.background,
    fontSize: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
});
