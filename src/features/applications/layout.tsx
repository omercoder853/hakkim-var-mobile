import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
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
  getChatSummary,
  useChat,
  type Chat,
} from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

const ANALYSIS_SECTION_LABELS: Record<string, string> = {
  description: 'Genel değerlendirme',
  detected_issues: 'Tespit edilen hususlar',
  observations: 'Gözlemler',
  limitations: 'Sınırlamalar',
};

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

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAnalysisText(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.trim() ? [value.trim()] : [];
  }
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (typeof item === 'string') {
      return item.trim() ? [item.trim()] : [];
    }
    return item && typeof item === 'object' ? [JSON.stringify(item)] : [];
  });
}

type SwipeableCaseCardProps = {
  chat: Chat;
  onOpen: () => void;
  onDelete: () => void;
};

function SwipeableCaseCard({ chat, onOpen, onDelete }: SwipeableCaseCardProps) {
  return (
    <ReanimatedSwipeable
      containerStyle={styles.swipeableCaseCard}
      friction={2}
      overshootRight={false}
      renderRightActions={() => (
        <View style={styles.deleteActionContainer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${chat.title || 'Vakayı'} sil`}
            onPress={onDelete}
            style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}>
            <Ionicons name="trash-outline" size={20} color={Colors.background} />
            <Text style={styles.deleteActionText}>Sil</Text>
          </Pressable>
        </View>
      )}>
      <Pressable
        accessibilityRole="button"
        onPress={onOpen}
        style={({ pressed }) => [
          styles.caseCard,
          pressed ? styles.caseCardPressed : null,
        ]}>
        <View style={styles.caseCopy}>
            <Text numberOfLines={2} style={styles.caseTitle}>
              {chat.title || 'Yeni sohbet'}
            </Text>
            <View style={styles.caseDate}>
              <Ionicons name="calendar-outline" size={13} color={Colors.secondaryText} />
              <Text style={styles.caseDateText}>
                Oluşturulma · {formatDate(chat.created_at)}
              </Text>
          </View>
        </View>
          <View style={styles.caseArrow}>
            <Ionicons name="chevron-forward" size={17} color={Colors.active} />
          </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
}

export default function ApplicationsLayout() {
  const { chatId } = useLocalSearchParams<{ chatId?: string }>();
  const {
    chats,
    hasFetchedChats,
    attachmentsByChatId,
    fetchChats,
    fetchAttachments,
    deleteChat,
  } = useChat();
  const { showToast, showAlert, hideAlert, setAlertLoading } = useFeedback();
  const [isLoadingChats, setIsLoadingChats] = useState(() => chats.length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chatsLoadFailed, setChatsLoadFailed] = useState(false);
  const [attachmentsFailedForChatId, setAttachmentsFailedForChatId] = useState<string | null>(null);
  const [expandedAnalysisIds, setExpandedAnalysisIds] = useState<Set<string>>(() => new Set());
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);
  const [isEvidenceExpanded, setIsEvidenceExpanded] = useState(false);
  const [imageToPreview, setImageToPreview] = useState<string | null>(null);

  const selectedChatId = chatId ?? null;
  const selectedChat = chats.find((chat) => chat.id === selectedChatId) ?? null;
  const selectedChatSummary = getChatSummary(selectedChat?.user_summary);
  const evidence = useMemo(
    () => (selectedChatId ? attachmentsByChatId[selectedChatId] ?? [] : []),
    [attachmentsByChatId, selectedChatId],
  );

  useEffect(() => {
    if (
      (selectedChatId && selectedChat) ||
      (!selectedChatId && chats.length > 0)
    ) {
      return;
    }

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
  }, [chats.length, fetchChats, selectedChat, selectedChatId, showToast]);

  useEffect(() => {
    if (!selectedChatId || attachmentsByChatId[selectedChatId] !== undefined) {
      return;
    }

    const activeChatId = selectedChatId;
    void fetchAttachments(activeChatId)
      .catch(() => {
      setAttachmentsFailedForChatId(activeChatId);
        showToast(
          'Kanıtlar yüklenemedi',
          'Bu vakanın ekleri alınamadı. Tekrar deneyin.',
          'danger',
        );
      });
  }, [attachmentsByChatId, fetchAttachments, selectedChatId, showToast]);

  const isLoadingAttachments = Boolean(
    selectedChatId &&
    attachmentsByChatId[selectedChatId] === undefined &&
    attachmentsFailedForChatId !== selectedChatId,
  );

  const retryAttachments = () => {
    if (!selectedChatId) {
      return;
    }
    const chatId = selectedChatId;
    setAttachmentsFailedForChatId(null);
    void fetchAttachments(chatId)
      .catch(() => {
        setAttachmentsFailedForChatId(chatId);
        showToast('Kanıtlar yüklenemedi', 'Lütfen tekrar deneyin.', 'danger');
      });
  };

  const refreshCases = async () => {
    if (isRefreshing) {
      return;
    }

    setIsRefreshing(true);
    try {
      await fetchChats();
    } catch {
      showToast('Vakalar yenilenemedi', 'Listeyi yenilerken bir sorun oluştu.', 'danger');
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmDeleteChat = (chat: Chat) => {
    const handleDelete = async () => {
      setAlertLoading(true);
      try {
        await deleteChat(chat.id);
        hideAlert();
        showToast('Vaka silindi', 'Vaka ve sohbet içeriği kaldırıldı.', 'success');
      } catch {
        hideAlert();
        showToast('Vaka silinemedi', 'Lütfen tekrar deneyin.', 'danger');
      }
    };

    showAlert(
      'Vaka silinsin mi?',
      `"${chat.title || 'Yeni sohbet'}" ve bu sohbete ait içerikler kalıcı olarak silinecek.`,
      [
        { text: 'Vazgeç', action: hideAlert, style: 'cancel' },
        { text: 'Vakayı sil', action: handleDelete, style: 'danger', needLoading: true },
      ],
    );
  };

  const toggleAnalysis = (attachmentId: string) => {
    setExpandedAnalysisIds((current) => {
      const next = new Set(current);
      if (next.has(attachmentId)) {
        next.delete(attachmentId);
      } else {
        next.add(attachmentId);
      }
      return next;
    });
  };

  const openChat = (chat: Chat) => {
    router.push({ pathname: '/chat', params: { chatId: chat.id } });
  };

  const openCase = (caseChatId: string) => {
    router.push({
      pathname: '/case/[chatId]',
      params: { chatId: caseChatId },
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {selectedChat ? (
        <View style={styles.screen}>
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
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isSummaryExpanded }}
                onPress={() => setIsSummaryExpanded((current) => !current)}
                style={styles.sectionHeading}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="document-text-outline" size={17} color={Colors.modules.legalAnalysis.accent} />
                </View>
                <Text style={styles.sectionTitle}>Sohbet özeti</Text>
                <Ionicons
                  name={isSummaryExpanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={Colors.secondaryText}
                />
              </Pressable>
              {selectedChatSummary.summary.trim() ? (
                <Markdown style={summaryMarkdownStyle}>
                  {selectedChatSummary.summary.trim()}
                </Markdown>
              ) : (
                <Text style={styles.summaryEmptyText}>
                  Bu sohbet için henüz bir özet oluşturulmadı.
                </Text>
              )}
              {isSummaryExpanded ? (
                <View style={styles.processSection}>
                  <Text style={styles.processTitle}>Süreç ve çıktılar</Text>
                  {selectedChatSummary.process.trim() ? (
                    <ScrollView
                      nestedScrollEnabled
                      showsVerticalScrollIndicator
                      style={styles.processScroll}>
                      <Markdown style={summaryMarkdownStyle}>
                        {selectedChatSummary.process.trim()}
                      </Markdown>
                    </ScrollView>
                  ) : (
                    <Text style={styles.summaryEmptyText}>
                      Bu sohbet için henüz süreç bilgisi bulunmuyor.
                    </Text>
                  )}
                </View>
              ) : null}
            </View>

            <View style={styles.sectionCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isEvidenceExpanded }}
                onPress={() => setIsEvidenceExpanded((current) => !current)}
                style={styles.sectionHeading}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="images-outline" size={17} color={Colors.modules.evidencePackage.accent} />
                </View>
                <Text style={styles.sectionTitle}>Kanıtlarım</Text>
                {evidence.length ? (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{evidence.length}</Text>
                  </View>
                ) : null}
                <Ionicons
                  name={isEvidenceExpanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={Colors.secondaryText}
                />
              </Pressable>

              {isEvidenceExpanded && isLoadingAttachments ? (
                <View style={styles.evidenceStatus}>
                  <ActivityIndicator size="small" color={Colors.active} />
                  <Text style={styles.mutedText}>Kanıtlar yükleniyor...</Text>
                </View>
              ) : isEvidenceExpanded && attachmentsFailedForChatId === selectedChat.id ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={retryAttachments}
                  style={styles.evidenceStatus}>
                  <Ionicons name="refresh-outline" size={18} color={Colors.active} />
                  <Text style={styles.retryText}>Yüklenemedi · Tekrar dene</Text>
                </Pressable>
              ) : isEvidenceExpanded && evidence.length ? (
                <View style={styles.evidenceList}>
                  {evidence.map((attachment) => (
                      <View key={attachment.id} style={styles.evidenceCard}>
                        <View style={styles.evidenceRow}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={attachment.file_name || 'Kanıt görselini görüntüle'}
                            onPress={() => setImageToPreview(attachment.url)}
                            style={({ pressed }) => [styles.evidenceImageButton, pressed && styles.pressed]}>
                            <Image
                              source={{ uri: attachment.url }}
                              resizeMode="cover"
                              style={styles.evidenceImage}
                            />
                          </Pressable>
                          <View style={styles.evidenceCopy}>
                            <Text numberOfLines={2} style={styles.evidenceName}>
                              {attachment.name || attachment.file_name || 'Görsel kanıt'}
                            </Text>
                            <Text style={styles.evidenceMeta}>
                              {formatDateTime(attachment.created_at)}
                            </Text>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityState={{ expanded: expandedAnalysisIds.has(attachment.id) }}
                              onPress={() => toggleAnalysis(attachment.id)}
                              style={styles.analysisToggle}>
                              <Ionicons
                                name={expandedAnalysisIds.has(attachment.id) ? 'chevron-up' : 'sparkles-outline'}
                                size={15}
                                color={Colors.modules.evidencePackage.accent}
                              />
                              <Text style={styles.analysisToggleText}>
                                {expandedAnalysisIds.has(attachment.id) ? 'Analizi gizle' : 'Analizi görüntüle'}
                              </Text>
                            </Pressable>
                        </View>
                        </View>
                        {expandedAnalysisIds.has(attachment.id) ? (
                          <View style={styles.analysisContent}>
                            {attachment.analysis ? (
                              Object.entries(ANALYSIS_SECTION_LABELS).map(([key, title]) => {
                                const values = getAnalysisText(attachment.analysis?.result[key]);
                                if (!values.length && key !== 'detected_issues') {
                                  return null;
                                }
                                return (
                                  <View key={key} style={styles.analysisSection}>
                                    <Text style={styles.analysisSectionTitle}>{title}</Text>
                                    {values.length ? values.map((value, index) => (
                                      <Text key={`${key}-${index}`} style={styles.analysisText}>
                                        {key === 'description' ? value : `• ${value}`}
                                      </Text>
                                    )) : (
                                      <Text style={styles.analysisText}>Belirlenen sorun bulunmuyor.</Text>
                                    )}
                                  </View>
                                );
                              })
                            ) : (
                              <Text style={styles.analysisText}>Bu görsel için analiz bilgisi bulunmuyor.</Text>
                            )}
                          </View>
                        ) : null}
                      </View>
                  ))}
                </View>
              ) : isEvidenceExpanded ? (
                <View style={styles.noEvidence}>
                  <Ionicons name="image-outline" size={18} color={Colors.secondaryText} />
                  <Text style={styles.mutedText}>Bu sohbete henüz kanıt eklenmedi.</Text>
                </View>
              ) : null}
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
      ) : selectedChatId ? (
        <View style={[styles.screen, styles.centerState]}>
          {chatsLoadFailed ? (
            <>
              <Text style={styles.emptyTitle}>Vaka bilgileri yüklenemedi</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setIsLoadingChats(true);
                  setChatsLoadFailed(false);
                  void fetchChats()
                    .catch(() => {
                      setChatsLoadFailed(true);
                      showToast('Vaka yüklenemedi', 'Lütfen tekrar deneyin.', 'danger');
                    })
                    .finally(() => setIsLoadingChats(false));
                }}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Tekrar dene</Text>
              </Pressable>
            </>
          ) : (
            <>
              <ActivityIndicator size="large" color={Colors.active} />
              <Text style={styles.mutedText}>Vaka bilgileri yükleniyor...</Text>
            </>
          )}
        </View>
      ) : (
        <View style={styles.screen}>
          <View style={styles.listHeader}>
            <View style={styles.listHeaderRow}>
              <View style={styles.listHeaderCopy}>
                <View style={styles.listTitleRow}>
                  <Text style={styles.pageTitle}>Vakalarım</Text>
                  <View style={styles.caseCountBadge}>
                    <Text style={styles.caseCountValue}>{chats.length}</Text>
                  </View>
                </View>
                <Text style={styles.pageSubtitle}>Oluşturduğun tüm vakalar burada</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Yeni sohbet başlat"
                onPress={() => router.push('/chat')}
                style={({ pressed }) => [
                  styles.newChatButton,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="add" size={25} color={Colors.background} />
              </Pressable>
            </View>
            <View style={styles.listDivider} />
          </View>

          {isLoadingChats && !hasFetchedChats ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.active} />
              <Text style={styles.mutedText}>Sohbetlerin yükleniyor...</Text>
            </View>
          ) : chatsLoadFailed && chats.length === 0 ? (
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
          ) : (
            <FlatList
              alwaysBounceVertical
              contentContainerStyle={chats.length ? styles.caseList : styles.caseListEmpty}
              data={chats}
              keyExtractor={(chat) => chat.id}
              refreshing={isRefreshing}
              onRefresh={() => void refreshCases()}
              renderItem={({ item }) => (
                <SwipeableCaseCard
                  chat={item}
                  onOpen={() => openCase(item.id)}
                  onDelete={() => confirmDeleteChat(item)}
                />
              )}
              ListEmptyComponent={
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
              }
            />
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
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 16,
    gap: 18,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  listHeaderCopy: {
    flex: 1,
    gap: 4,
  },
  listTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  caseCountBadge: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 15,
    backgroundColor: Colors.surface,
  },
  caseCountValue: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '700',
  },
  newChatButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
    backgroundColor: Colors.active,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 2,
  },
  listDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
  },
  pageTitle: {
    color: Colors.text,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  caseList: {
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 24,
    gap: 10,
  },
  caseListEmpty: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  swipeableCaseCard: {
    borderRadius: 20,
  },
  deleteActionContainer: {
    width: 82,
    alignSelf: 'stretch',
    overflow: 'hidden',
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    backgroundColor: Colors.danger,
  },
  deleteAction: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.danger,
  },
  deleteActionText: {
    color: Colors.background,
    fontSize: 11,
    fontWeight: '700',
  },
  caseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 82,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 7,
    elevation: 1,
  },
  caseCardPressed: {
    backgroundColor: Colors.softSurface,
  },
  caseCopy: {
    flex: 1,
    justifyContent: 'center',
  },
  caseTitle: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  caseDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
  caseDateText: {
    color: Colors.secondaryText,
    fontSize: 11,
  },
  caseArrow: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: Colors.softSurface,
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
  processSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    gap: 8,
  },
  processTitle: {
    color: Colors.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  processScroll: {
    maxHeight: 240,
    flexGrow: 0,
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
    gap: 10,
  },
  evidenceCard: {
    width: '100%',
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 15,
    backgroundColor: Colors.background,
  },
  evidenceRow: {
    alignItems: 'stretch',
    gap: 8,
  },
  evidenceImageButton: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  evidenceImage: {
    width: '100%',
    height: 112,
    backgroundColor: Colors.softSurface,
  },
  evidenceCopy: {
    alignItems: 'flex-start',
    gap: 5,
  },
  evidenceName: {
    color: Colors.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  evidenceMeta: {
    color: Colors.secondaryText,
    fontSize: 10,
  },
  analysisToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    paddingVertical: 4,
  },
  analysisToggleText: {
    color: Colors.modules.evidencePackage.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  analysisContent: {
    marginTop: 10,
    paddingTop: 10,
    gap: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  analysisSection: {
    gap: 4,
  },
  analysisSectionTitle: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  analysisText: {
    color: Colors.secondaryText,
    fontSize: 11,
    lineHeight: 17,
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
