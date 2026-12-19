import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Markdown from 'react-native-markdown-display';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import {
  useChat,
  type Chat,
  type ChatAttachment,
  type ChatMessage,
} from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

const EMPTY_MESSAGES: ChatMessage[] = [];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getEvidence(messages: ReturnType<typeof useChat>['messagesByChatId'][string]) {
  const seen = new Set<string>();
  return messages
    .flatMap((message) => message.attachments)
    .filter((attachment): attachment is ChatAttachment => {
      if (attachment.type !== 'image' || !attachment.url || seen.has(attachment.url)) {
        return false;
      }
      seen.add(attachment.url);
      return true;
    });
}

export default function ApplicationsLayout() {
  const { chats, messagesByChatId, fetchChats, fetchMessages } = useChat();
  const { showToast } = useFeedback();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [chatsLoadFailed, setChatsLoadFailed] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messagesLoadFailed, setMessagesLoadFailed] = useState(false);
  const [imageToPreview, setImageToPreview] = useState<string | null>(null);

  const selectedChat = chats.find((chat) => chat.id === selectedChatId) ?? null;
  const selectedMessages = selectedChatId
    ? messagesByChatId[selectedChatId] ?? EMPTY_MESSAGES
    : EMPTY_MESSAGES;
  const evidence = useMemo(() => getEvidence(selectedMessages), [selectedMessages]);

  useEffect(() => {
    let isMounted = true;
    void fetchChats()
      .catch(() => {
        if (isMounted) {
          setChatsLoadFailed(true);
          showToast('Vakalar yüklenemedi', 'Sohbet kayıtları alınamadı. Tekrar deneyin.', 'danger');
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingChats(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [fetchChats, showToast]);

  const selectCase = (chatId: string) => {
    setSelectedChatId(chatId);
    setIsLoadingMessages(true);
    setMessagesLoadFailed(false);
    void fetchMessages(chatId)
      .catch(() => {
        setMessagesLoadFailed(true);
        showToast(
          'Kanıtlar yüklenemedi',
          'Bu sohbetin mesajları alınamadı. Tekrar deneyin.',
          'danger',
        );
      })
      .finally(() => setIsLoadingMessages(false));
  };

  const retryMessages = () => {
    if (!selectedChatId) {
      return;
    }
    setIsLoadingMessages(true);
    setMessagesLoadFailed(false);
    void fetchMessages(selectedChatId)
      .catch(() => {
        setMessagesLoadFailed(true);
        showToast('Kanıtlar yüklenemedi', 'Lütfen tekrar deneyin.', 'danger');
      })
      .finally(() => setIsLoadingMessages(false));
  };

  const openChat = (chat: Chat) => {
    router.push({ pathname: '/chat', params: { chatId: chat.id } });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {selectedChat ? (
        <View style={styles.screen}>
          <View style={styles.detailHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vakalarım listesine dön"
              onPress={() => setSelectedChatId(null)}
              style={styles.backButton}>
              <Ionicons name="chevron-back" size={22} color={Colors.active} />
            </Pressable>
            <View style={styles.detailHeaderCopy}>
              <Text style={styles.headerEyebrow}>VAKA DETAYI</Text>
              <Text numberOfLines={1} style={styles.detailHeaderTitle}>{selectedChat.title}</Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.detailContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.detailIntro}>
              <View style={styles.detailIcon}>
                <Ionicons name="folder-open-outline" size={21} color={Colors.active} />
              </View>
              <View style={styles.detailIntroCopy}>
                <Text style={styles.detailTitle}>{selectedChat.title}</Text>
                <Text style={styles.dateText}>Oluşturulma: {formatDate(selectedChat.created_at)}</Text>
              </View>
            </View>

            <View style={styles.sectionCard}>
              <View style={styles.sectionHeading}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="document-text-outline" size={17} color={Colors.modules.legalAnalysis.accent} />
                </View>
                <Text style={styles.sectionTitle}>Sohbet özeti</Text>
              </View>
              {selectedChat.summary.trim() ? (
                <Markdown style={summaryMarkdownStyle}>{selectedChat.summary.trim()}</Markdown>
              ) : (
                <Text style={styles.summaryEmptyText}>
                  Bu sohbet için henüz bir özet oluşturulmadı.
                </Text>
              )}
            </View>

            <View style={styles.sectionCard}>
              <View style={styles.sectionHeading}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="images-outline" size={17} color={Colors.modules.evidencePackage.accent} />
                </View>
                <Text style={styles.sectionTitle}>Kanıtlarım</Text>
                {evidence.length ? (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{evidence.length}</Text>
                  </View>
                ) : null}
              </View>

              {isLoadingMessages ? (
                <View style={styles.evidenceStatus}>
                  <ActivityIndicator size="small" color={Colors.active} />
                  <Text style={styles.mutedText}>Sohbet ekleri yükleniyor...</Text>
                </View>
              ) : messagesLoadFailed ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={retryMessages}
                  style={styles.evidenceStatus}>
                  <Ionicons name="refresh-outline" size={18} color={Colors.active} />
                  <Text style={styles.retryText}>Yüklenemedi · Tekrar dene</Text>
                </Pressable>
              ) : evidence.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.evidenceList}>
                    {evidence.map((attachment) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={attachment.file_name || 'Kanıt görselini görüntüle'}
                        key={attachment.id}
                        onPress={() => setImageToPreview(attachment.url)}
                        style={styles.evidenceItem}>
                        <Image
                          source={{ uri: attachment.url }}
                          resizeMode="cover"
                          style={styles.evidenceImage}
                        />
                        <Text numberOfLines={1} style={styles.evidenceName}>
                          {attachment.file_name || 'Görsel kanıt'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              ) : (
                <View style={styles.noEvidence}>
                  <Ionicons name="image-outline" size={18} color={Colors.secondaryText} />
                  <Text style={styles.mutedText}>Bu sohbete henüz kanıt eklenmedi.</Text>
                </View>
              )}
            </View>
          </ScrollView>

          <View style={styles.detailFooter}>
            <Pressable
              accessibilityRole="button"
              onPress={() => openChat(selectedChat)}
              style={({ pressed }) => [styles.chatButton, pressed && styles.pressed]}>
              <Ionicons name="chatbubble-ellipses-outline" size={19} color={Colors.background} />
              <Text style={styles.chatButtonText}>Sohbete git</Text>
              <Ionicons name="arrow-forward" size={17} color={Colors.background} />
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.screen}>
          <View style={styles.listHeader}>
            <Text style={styles.headerEyebrow}>KONUŞMALARIN</Text>
            <Text style={styles.pageTitle}>Vakalarım</Text>
            <Text style={styles.pageSubtitle}>
              Sohbetlerin, özetlerin ve paylaştığın kanıtlar burada.
            </Text>
          </View>

          {isLoadingChats ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.active} />
              <Text style={styles.mutedText}>Sohbetlerin yükleniyor...</Text>
            </View>
          ) : chatsLoadFailed ? (
            <View style={styles.centerState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="cloud-offline-outline" size={25} color={Colors.danger} />
              </View>
              <Text style={styles.emptyTitle}>Vakalar yüklenemedi</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setIsLoadingChats(true);
                  setChatsLoadFailed(false);
                  void fetchChats()
                    .catch(() => {
                      setChatsLoadFailed(true);
                      showToast('Vakalar yüklenemedi', 'Lütfen tekrar deneyin.', 'danger');
                    })
                    .finally(() => setIsLoadingChats(false));
                }}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Tekrar dene</Text>
              </Pressable>
            </View>
          ) : chats.length ? (
            <FlatList
              contentContainerStyle={styles.caseList}
              data={chats}
              keyExtractor={(chat) => chat.id}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => selectCase(item.id)}
                  style={({ pressed }) => [styles.caseCard, pressed && styles.pressed]}>
                  <View style={styles.caseIcon}>
                    <Ionicons name="chatbox-ellipses-outline" size={19} color={Colors.active} />
                  </View>
                  <View style={styles.caseCopy}>
                    <Text numberOfLines={1} style={styles.caseTitle}>
                      {item.title || 'Yeni sohbet'}
                    </Text>
                    <Text numberOfLines={2} style={styles.caseSummary}>
                      {item.summary?.trim() || 'Sohbet özeti henüz eklenmedi.'}
                    </Text>
                    <Text style={styles.caseDate}>{formatDate(item.updated_at || item.created_at)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.inactive} />
                </Pressable>
              )}
            />
          ) : (
            <View style={styles.centerState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="folder-open-outline" size={25} color={Colors.active} />
              </View>
              <Text style={styles.emptyTitle}>Henüz bir vakan yok</Text>
              <Text style={styles.emptyDescription}>
                Asistanla yeni bir sohbet başlattığında burada görünür.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/chat')}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Sohbet başlat</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      <Modal
        animationType="fade"
        onRequestClose={() => setImageToPreview(null)}
        statusBarTranslucent
        transparent
        visible={imageToPreview !== null}>
        <View style={styles.imageOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Görseli kapat"
            onPress={() => setImageToPreview(null)}
            style={StyleSheet.absoluteFill}
          />
          {imageToPreview ? (
            <Image source={{ uri: imageToPreview }} resizeMode="contain" style={styles.fullImage} />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            onPress={() => setImageToPreview(null)}
            style={styles.closeButton}>
            <Ionicons name="close" size={24} color={Colors.background} />
          </Pressable>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const summaryMarkdownStyle = {
  body: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 6,
  },
  heading1: {
    color: Colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 8,
  },
  heading2: {
    color: Colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 6,
  },
  heading3: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 5,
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
  bullet_list: {
    marginBottom: 6,
  },
  ordered_list: {
    marginBottom: 6,
  },
  list_item: {
    marginBottom: 3,
  },
  blockquote: {
    borderLeftWidth: 3,
    marginVertical: 4,
    borderLeftColor: Colors.border,
    backgroundColor: Colors.softSurface,
    borderRadius: 5,
    paddingVertical: 5,
  },
  code_inline: {
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: Colors.softSurface,
  },
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  listHeader: {
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 18,
  },
  headerEyebrow: {
    color: Colors.secondaryText,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  pageTitle: {
    marginTop: 6,
    color: Colors.active,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
  },
  pageSubtitle: {
    maxWidth: 360,
    marginTop: 7,
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 21,
  },
  caseList: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 10,
  },
  caseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  caseIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.softSurface,
  },
  caseCopy: {
    flex: 1,
  },
  caseTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  caseSummary: {
    marginTop: 5,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 17,
  },
  caseDate: {
    marginTop: 8,
    color: Colors.inactive,
    fontSize: 10,
  },
  detailHeader: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  detailHeaderCopy: {
    flex: 1,
  },
  detailHeaderTitle: {
    marginTop: 3,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  detailContent: {
    padding: 20,
    paddingBottom: 28,
    gap: 14,
  },
  detailIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 2,
  },
  detailIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.softSurface,
  },
  detailIntroCopy: {
    flex: 1,
  },
  detailTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  dateText: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 11,
  },
  sectionCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 12,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: Colors.softSurface,
  },
  sectionTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryEmptyText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: Colors.modules.evidencePackage.tint,
  },
  countBadgeText: {
    color: Colors.modules.evidencePackage.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  evidenceList: {
    flexDirection: 'row',
    gap: 10,
  },
  evidenceItem: {
    width: 116,
  },
  evidenceImage: {
    width: 116,
    height: 100,
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  evidenceName: {
    marginTop: 6,
    color: Colors.secondaryText,
    fontSize: 10,
  },
  evidenceStatus: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  noEvidence: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  mutedText: {
    color: Colors.secondaryText,
    fontSize: 12,
  },
  retryText: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '600',
  },
  detailFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chatButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 15,
    backgroundColor: Colors.active,
  },
  chatButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 50,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: Colors.softSurface,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    maxWidth: 280,
    marginTop: 7,
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  secondaryButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingHorizontal: 18,
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  secondaryButtonText: {
    color: Colors.active,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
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
  closeButton: {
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
