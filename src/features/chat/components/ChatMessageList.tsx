import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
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

const loadingAnimation = require('../../../../assets/hakkım_var_loadingAnimation.json');
const chatThinkingAnimation = require('../../../../assets/hakkım_var_chatThinkingAnimation.json');
const robotAnimation = require('../../../../assets/hakkım_var_ai_robot.json');

const starterPrompts = [
  'Ürünü iade edebilir miyim?',
  'Ayıplı ürün için ne yapmalıyım?',
  'Satıcıya nasıl başvurabilirim?',
];

function WelcomeRobotAnimation() {
  const animationRef = useRef<LottieView>(null);
  const replayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleAnimationFinish = useCallback((isCancelled: boolean) => {
    if (isCancelled) {
      return;
    }
    replayTimerRef.current = setTimeout(() => {
      animationRef.current?.play();
    }, 1500);
  }, []);

  useEffect(
    () => () => {
      if (replayTimerRef.current) {
        clearTimeout(replayTimerRef.current);
      }
    },
    [],
  );

  return (
    <LottieView
      ref={animationRef}
      source={robotAnimation}
      autoPlay
      loop={false}
      onAnimationFinish={handleAnimationFinish}
      style={styles.welcomeRobotAnimation}
    />
  );
}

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
  const messageBody = (
    <>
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
        <Markdown style={isUser ? userMarkdownStyle : assistantMarkdownStyle}>
          {content}
        </Markdown>
      ) : null}
    </>
  );

  return (
    <View
      style={[
        styles.messageRow,
        isUser ? styles.userMessageRow : styles.assistantMessageRow,
      ]}>
      {isUser ? (
        <View style={[styles.messageBubble, styles.userBubble]}>
          {messageBody}
          <Text style={[styles.messageTime, styles.userMessageTime]}>
            {formatMessageTime(createdAt)}
          </Text>
        </View>
      ) : (
        <View style={styles.assistantMessage}>
          <View style={styles.assistantMeta}>
            <View style={styles.assistantMark}>
              <Ionicons name="sparkles" size={13} color={Colors.active} />
            </View>
            <Text style={styles.assistantName}>Hakkım Var</Text>
            <Text style={styles.assistantMessageTime}>{formatMessageTime(createdAt)}</Text>
          </View>
          {messageBody}
        </View>
      )}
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
  const scrollToLatest = useCallback(() => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, []);

  useEffect(() => {
    if (sortedMessages.length || pendingExchanges.length) {
      scrollToLatest();
    }
  }, [pendingExchanges.length, scrollToLatest, sortedMessages.length]);

  return (
    <>
      <FlatList
        ref={listRef}
        data={sortedMessages}
        keyExtractor={(message) => message.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        onContentSizeChange={scrollToLatest}
        ListEmptyComponent={
          pendingExchanges.length ? (
            <View />
          ) : (
            <View style={styles.emptyState}>
              {isLoading ? (
                <LottieView
                  source={loadingAnimation}
                  autoPlay
                  loop
                  style={styles.loadingAnimation}
                />
              ) : isNewChat ? (
                <WelcomeRobotAnimation />
              ) : (
                <View style={styles.welcomeMark}>
                  <Ionicons name="sparkles" size={22} color={Colors.active} />
                </View>
              )}
              {!isLoading && isNewChat ? (
                <Text style={styles.welcomeEyebrow}>TÜKETİCİ HAKLARI ASİSTANI</Text>
              ) : null}
              <Text style={styles.welcomeTitle}>
                {isLoading
                  ? 'Sohbet yükleniyor...'
                  : isNewChat
                    ? 'Haklarınızı birlikte arayalım'
                    : 'Bu sohbette henüz mesaj yok.'}
              </Text>
              {!isLoading && isNewChat ? (
                <Text style={styles.welcomeSubtitle}>
                  Sorununuzu yazın ya da aşağıdaki konulardan biriyle başlayın.
                </Text>
              ) : null}
              {!isLoading && isNewChat ? (
                <View style={styles.starterPrompts}>
                  {starterPrompts.map((prompt) => (
                    <Pressable
                      accessibilityRole="button"
                      disabled={isSending}
                      key={prompt}
                      onPress={() => onSubmitAction(prompt)}
                      style={({ pressed }) => [
                        styles.starterPrompt,
                        (pressed || isSending) && styles.starterPromptPressed,
                      ]}>
                      <Ionicons name="arrow-forward" size={13} color={Colors.active} />
                      <Text style={styles.starterPromptText}>{prompt}</Text>
                    </Pressable>
                  ))}
                </View>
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
                          <LottieView
                            source={chatThinkingAnimation}
                            autoPlay
                            loop
                            style={styles.chatThinkingAnimation}
                          />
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
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  loadingAnimation: {
    width: 210,
    height: 150,
    marginBottom: 8,
  },
  welcomeOrb: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(92, 64, 51, 0.12)',
    borderRadius: 30,
    backgroundImage:
      'linear-gradient(145deg, rgba(255, 255, 255, 0.96) 0%, rgba(239, 226, 215, 0.92) 100%)',
  },
  welcomeRobotAnimation: {
    width: 176,
    height: 176,
  },
  welcomeOrbGlow: {
    position: 'absolute',
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundImage:
      'radial-gradient(ellipse at center, rgba(193, 151, 118, 0.3) 0%, rgba(193, 151, 118, 0) 72%)',
  },
  welcomeOrbDot: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  welcomeOrbDotTop: {
    top: 14,
    right: 18,
    width: 7,
    height: 7,
  },
  welcomeOrbDotSide: {
    bottom: 18,
    left: 15,
    width: 5,
    height: 5,
  },
  welcomeEyebrow: {
    marginBottom: 8,
    color: Colors.active,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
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
    maxWidth: 340,
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  starterPrompts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  starterPrompt: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(92, 64, 51, 0.14)',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  starterPromptText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '500',
  },
  starterPromptPressed: {
    opacity: 0.72,
  },
  messageRow: {
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 16,
  },
  userMessageRow: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  assistantMessageRow: {
    alignSelf: 'stretch',
  },
  assistantMessage: {
    width: '100%',
  },
  assistantMeta: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  assistantMark: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assistantName: {
    color: Colors.active,
    fontSize: 11,
    fontWeight: '700',
  },
  assistantMessageTime: {
    marginLeft: 'auto',
    color: Colors.secondaryText,
    fontSize: 10,
  },
  messageBubble: {
    maxWidth: '86%',
    minWidth: 74,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 7,
    borderRadius: 18,
  },
  userBubble: {
    maxWidth: '84%',
    borderBottomRightRadius: 6,
    backgroundColor: Colors.active,
  },
  messageImage: {
    width: 220,
    maxWidth: '100%',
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
    gap: 8,
  },
  unsupportedAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingVertical: 8,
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
  chatThinkingAnimation: {
    width: 80,
    height: 80,
    marginLeft:-20
  },
  thinkingText: {
    color: Colors.secondaryText,
    fontSize: 12,
    marginLeft:-20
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
