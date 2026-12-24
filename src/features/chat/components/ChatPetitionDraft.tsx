import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Markdown, { MarkdownIt } from 'react-native-markdown-display';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import type { ChatPetitionDraftAction } from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { UnlockPinModal } from '@/features/profile/components/UnlockPinModal';
import {
  getSensitivePersonalInfo,
  hasPersonalInfoPin,
  hasSensitivePersonalInfo,
  type SensitivePersonalInfo,
} from '@/features/profile/services/sensitiveProfileStorage';

type ChatPetitionDraftProps = {
  action: ChatPetitionDraftAction;
};

const markdownParser = MarkdownIt({ html: false, linkify: false, typographer: false });

const markdownDisplayStyle = {
  body: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  heading1: {
    color: Colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginTop: 0,
    marginBottom: 12,
    textAlign: 'center',
  },
  heading2: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 6,
  },
  heading3: {
    color: Colors.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 5,
  },
  heading4: {
    color: Colors.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 5,
    marginBottom: 4,
  },
  heading5: {
    color: Colors.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  heading6: {
    color: Colors.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 8,
  },
  strong: {
    fontWeight: '700',
  },
  em: {
    fontStyle: 'italic',
  },
  bullet_list: {
    marginBottom: 8,
  },
  ordered_list: {
    marginBottom: 8,
  },
  list_item: {
    marginBottom: 3,
  },
};

function createPetitionHtml(markdown: string) {
  const renderedMarkdown = markdownParser.render(markdown);
  return `<!DOCTYPE html>
<html lang="tr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      @page { margin: 22mm 20mm; }
      body {
        color: #24201d;
        font-family: "Times New Roman", serif;
        font-size: 12pt;
        line-height: 1.55;
      }
      h1, h2, h3, h4, h5, h6 {
        color: inherit;
        font-family: inherit;
        font-size: 12pt;
        line-height: 1.4;
        margin: 0 0 10pt;
      }
      h1 { font-size: 14pt; text-align: center; margin-bottom: 14pt; }
      h2 { font-size: 13pt; margin-top: 8pt; }
      p { margin: 0 0 9pt; }
      ul, ol { margin: 0 0 9pt; padding-left: 22pt; }
      li { margin-bottom: 4pt; }
      blockquote {
        border-left: 2pt solid #9a8b7b;
        color: #4a433d;
        margin: 10pt 0;
        padding-left: 10pt;
      }
      pre, code {
        font-family: "Courier New", monospace;
        font-size: 10pt;
        white-space: pre-wrap;
      }
      table { border-collapse: collapse; width: 100%; }
      th, td { border: 1px solid #aaa; padding: 5pt; text-align: left; }
      a { color: #3f342d; text-decoration: underline; }
    </style>
  </head>
  <body>${renderedMarkdown}</body>
</html>`;
}

function splitFullName(fullName: string | null): { name: string; surname: string } {
  const parts = fullName?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) {
    return { name: '', surname: '' };
  }
  return {
    name: parts[0],
    surname: parts.slice(1).join(' '),
  };
}

function escapePlaceholderKey(key: string): string {
  return key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replacePlaceholders(
  content: string,
  values: Record<string, string>,
): string {
  let replaced = content;
  Object.entries(values).forEach(([key, value]) => {
    if (!value) {
      return;
    }
    replaced = replaced.replace(
      new RegExp(`\\[${escapePlaceholderKey(key)}\\]`, 'g'),
      value,
    );
  });
  return replaced;
}

export default function ChatPetitionDraft({
  action,
}: ChatPetitionDraftProps) {
  const { height: windowHeight } = useWindowDimensions();
  const { showToast } = useFeedback();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const buildInitialDocument = () => [
    action.authority_title ? `# ${action.authority_title}` : '',
    action.subject ? `**KONU:** ${action.subject}` : '',
    action.petition_body,
  ]
    .filter(Boolean)
    .join('\n\n');

  const [document, setDocument] = useState(() =>
    buildInitialDocument(),
  );
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [isDraftOpen, setIsDraftOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [canAutoFill, setCanAutoFill] = useState(false);
  const [isPersonalInfoFilled, setIsPersonalInfoFilled] = useState(false);
  const [unlockModalVisible, setUnlockModalVisible] = useState(false);
  const editorHeight = Math.max(320, Math.min(windowHeight - 220, 620));
  const previewText = document
    .replace(/^#+\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const previewSummary = action.subject.trim() || previewText || 'Taslağınız düzenlemeye hazır.';

  useEffect(() => {
    let isMounted = true;

    const checkPersonalInfo = async () => {
      if (!userId) {
        if (isMounted) setCanAutoFill(false);
        return;
      }

      try {
        const [pinExists, dataExists] = await Promise.all([
          hasPersonalInfoPin(userId),
          hasSensitivePersonalInfo(userId),
        ]);
        if (isMounted) {
          const supportedKeys = new Set([
            'name',
            'surname',
            'identity_number',
            'address',
            'phone_number',
            'email',
            'date',
          ]);
          const hasMatchingPlaceholder = action.placeholders.some((placeholder) =>
            supportedKeys.has(placeholder.key),
          );
          setCanAutoFill(pinExists && dataExists && hasMatchingPlaceholder);
        }
      } catch {
        if (isMounted) setCanAutoFill(false);
      }
    };

    void checkPersonalInfo();
    return () => {
      isMounted = false;
    };
  }, [action, userId]);

  const handleOpenPersonalInfo = () => {
    if (!userId || !canAutoFill || isPersonalInfoFilled) {
      return;
    }
    setUnlockModalVisible(true);
  };

  const handlePersonalInfoUnlocked = async () => {
    setUnlockModalVisible(false);
    if (!userId) {
      return;
    }

    try {
      const info: SensitivePersonalInfo | null = await getSensitivePersonalInfo(userId);
      if (!info) {
        showToast(
          'Bilgi bulunamadı',
          'Şifreli kişisel bilgileriniz yüklenemedi.',
          'warning',
        );
        return;
      }

      const fullName = splitFullName(user?.full_name ?? null);
      const today = new Date();
      const date = [
        String(today.getDate()).padStart(2, '0'),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getFullYear()),
      ].join('.');
      const values: Record<string, string> = {
        name: fullName.name,
        surname: fullName.surname,
        identity_number: info.nationalId,
        address: info.address,
        phone_number: info.phone,
        email: user?.email ?? '',
        date,
      };
      const filledDocument = replacePlaceholders(document, values);

      if (filledDocument === document) {
        showToast(
          'Doldurulacak bilgi yok',
          'Bu taslakta eşleşen kayıtlı kişisel bilgi bulunamadı.',
          'warning',
        );
        return;
      }

      setDocument(filledDocument);
      setIsPersonalInfoFilled(true);
      showToast(
        'Bilgiler dolduruldu',
        'Şifreli kişisel bilgileriniz dilekçe taslağına eklendi.',
        'success',
      );
    } catch {
      showToast(
        'Bilgiler doldurulamadı',
        'Şifreli kişisel bilgileriniz okunurken bir hata oluştu.',
        'danger',
      );
    }
  };

  const openPortal = async () => {
    try {
      await Linking.openURL(action.portal_url);
    } catch {
      showToast(
        'Portal açılamadı',
        'Bu cihazda bağlantı açılmadan önce çevrim içi bağlantıları destekleyen bir uygulama bulunmalıdır.',
        'warning',
      );
    }
  };

  const saveAsPdf = async () => {
    if (isSaving) {
      return;
    }

    if (Platform.OS === 'web') {
      showToast(
        'PDF kaydedilemiyor',
        'Cihazınıza PDF kaydetmek için mobil uygulamayı kullanın.',
        'warning',
      );
      return;
    }

    setIsSaving(true);
    let stage = 'PDF oluşturma';
    try {
      const { base64 } = await Print.printToFileAsync({
        base64: true,
        html: createPetitionHtml(document),
      });
      if (!base64) {
        throw new Error('PDF içeriği oluşturulamadı.');
      }

      const pdfFile = new File(Paths.cache, `petition-${Date.now()}.pdf`);
      pdfFile.create({ intermediates: true, overwrite: true });
      await pdfFile.write(base64, { encoding: 'base64' });

      if (!(await Sharing.isAvailableAsync())) {
        showToast(
          'PDF oluşturuldu',
          'Paylaşım bu cihazda kullanılamıyor. PDF dosyası uygulamanın geçici dosyalarında oluşturuldu.',
          'warning',
        );
        return;
      }
      stage = 'PDF paylaşımı';
      await Sharing.shareAsync(pdfFile.uri, {
        dialogTitle: 'Dilekçeyi PDF olarak kaydet',
        mimeType: 'application/pdf',
        UTI: '.pdf',
      });
      showToast(
        'PDF hazır',
        'Açılan paylaşım menüsünden dilekçeyi cihazınıza kaydedebilirsiniz.',
        'success',
      );
    } catch (error) {
      console.error(`[ChatPetitionDraft] ${stage} başarısız oldu.`, error);
      showToast(
        'PDF kaydedilemedi',
        error instanceof Error && error.message
          ? error.message
          : 'Dilekçe PDF olarak hazırlanırken bilinmeyen bir sorun oluştu.',
        'danger',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dilekçe taslağını aç"
          onPress={() => setIsDraftOpen(true)}
          style={({ pressed }) => [styles.previewCard, pressed && styles.pressed]}>
          <View style={styles.previewIcon}>
            <Ionicons name="document-text-outline" size={19} color={Colors.active} />
          </View>
          <View style={styles.previewCopy}>
            <Text style={styles.previewEyebrow}>DİLEKÇE TASLAĞI</Text>
            <Text numberOfLines={1} style={styles.previewTitle}>
              {action.authority_title.trim() || 'İtiraz dilekçesi'}
            </Text>
            <Text numberOfLines={2} style={styles.previewSummary}>
              {previewSummary}
            </Text>
          </View>
          <View style={styles.previewAction}>
            <Text style={styles.previewActionText}>Aç</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.active} />
          </View>
        </Pressable>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setIsDraftOpen(false)}
        statusBarTranslucent
        visible={isDraftOpen}>
        <SafeAreaView edges={['top', 'bottom']} style={styles.modalSafeArea}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboard}>
            <View style={styles.modalScreen}>
              <View style={styles.header}>
                <View style={styles.headerIcon}>
                  <Ionicons name="document-text-outline" size={18} color={Colors.active} />
                </View>
                <View style={styles.headerCopy}>
                  <Text style={styles.eyebrow}>DÜZENLENEBİLİR DİLEKÇE TASLAĞI</Text>
                  <Text style={styles.title}>İtiraz yazınızı tamamlayın</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Dilekçe taslağını kapat"
                  onPress={() => setIsDraftOpen(false)}
                  style={styles.closeButton}>
                  <Ionicons name="close" size={21} color={Colors.text} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.modalScrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                {action.placeholders.length ? (
                  <View style={styles.placeholderNotice}>
                    <Ionicons
                      name="information-circle-outline"
                      size={17}
                      color={Colors.toastWarning}
                    />
                    <Text style={styles.placeholderNoticeText}>
                      Metindeki köşeli parantezli alanları kendinize uygun bilgilerle doldurun.
                    </Text>
                  </View>
                ) : null}

                <View style={styles.editorCard}>
                  <View style={styles.editorHeading}>
                    <View style={styles.editorHeadingLeft}>
                      {canAutoFill ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            isPersonalInfoFilled
                              ? 'Kişisel bilgiler dolduruldu'
                              : 'Şifreli kişisel bilgilerle doldur'
                          }
                          accessibilityState={{ disabled: isPersonalInfoFilled }}
                          disabled={isPersonalInfoFilled}
                          onPress={handleOpenPersonalInfo}
                          style={({ pressed }) => [
                            styles.autoFillButton,
                            isPersonalInfoFilled && styles.autoFillButtonFilled,
                            pressed && !isPersonalInfoFilled && styles.pressed,
                          ]}>
                          <Ionicons
                            name={isPersonalInfoFilled ? 'lock-closed-outline' : 'lock-open-outline'}
                            size={14}
                            color={isPersonalInfoFilled ? Colors.secondaryText : Colors.active}
                          />
                          <Text
                            style={[
                              styles.autoFillButtonText,
                              isPersonalInfoFilled && styles.autoFillButtonTextFilled,
                            ]}>
                            {isPersonalInfoFilled
                              ? 'Kişisel bilgiler dolduruldu'
                              : 'Kişisel bilgileri doldur'}
                          </Text>
                        </Pressable>
                      ) : (
                        <Text style={styles.fieldLabel}>Dilekçe metni</Text>
                      )}
                    </View>
                    <View style={styles.modeToggle}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Markdown önizlemesini göster"
                        onPress={() => setViewMode('preview')}
                        style={[
                          styles.modeToggleButton,
                          viewMode === 'preview' && styles.modeToggleActive,
                        ]}>
                        <Text
                          style={[
                            styles.modeToggleText,
                            viewMode === 'preview' && styles.modeToggleTextActive,
                          ]}>
                          Önizleme
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Dilekçeyi düzenle"
                        onPress={() => setViewMode('edit')}
                        style={[
                          styles.modeToggleButton,
                          viewMode === 'edit' && styles.modeToggleActive,
                        ]}>
                        <Text
                          style={[
                            styles.modeToggleText,
                            viewMode === 'edit' && styles.modeToggleTextActive,
                          ]}>
                          Düzenle
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                  {viewMode === 'edit' ? (
                    <TextInput
                      accessibilityLabel="Düzenlenebilir dilekçe metni"
                      autoCapitalize="sentences"
                      multiline
                      onChangeText={setDocument}
                      placeholderTextColor={Colors.inactive}
                      style={[styles.documentInput, { height: editorHeight }]}
                      textAlignVertical="top"
                      value={document}
                    />
                  ) : (
                    <View style={styles.markdownCard}>
                      <Markdown style={markdownDisplayStyle}>{document}</Markdown>
                    </View>
                  )}
                </View>

                {action.portal_url ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Tüketici şikayet portali"
                    onPress={() => void openPortal()}
                    style={({ pressed }) => [
                      styles.portalButton,
                      pressed && styles.pressed,
                    ]}>
                    <Ionicons name="open-outline" size={16} color={Colors.active} />
                    <View style={styles.portalCopy}>
                      <Text style={styles.portalLabel}>Başvuru portalı</Text>
                      <Text numberOfLines={1} style={styles.portalUrl}>
                        {action.portal_url}
                      </Text>
                    </View>
                  </Pressable>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="PDF olarak kaydet"
                  disabled={isSaving}
                  onPress={() => void saveAsPdf()}
                  style={({ pressed }) => [
                    styles.useButton,
                    isSaving && styles.useButtonDisabled,
                    pressed && !isSaving && styles.pressed,
                  ]}>
                  {isSaving ? (
                    <>
                      <ActivityIndicator size="small" color={Colors.background} />
                      <Text style={styles.useButtonText}>PDF hazırlanıyor...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="download-outline" size={17} color={Colors.background} />
                      <Text style={styles.useButtonText}>PDF olarak kaydet</Text>
                    </>
                  )}
                </Pressable>
              </ScrollView>

              <UnlockPinModal
                presentation="overlay"
                visible={unlockModalVisible}
                userId={userId}
                onClose={() => setUnlockModalVisible(false)}
                onForgotPin={() => {
                  setUnlockModalVisible(false);
                  router.push({
                    pathname: '/(tabs)/profile/account',
                    params: { openPinModal: '1' },
                  });
                }}
                onUnlocked={() => {
                  void handlePersonalInfoUnlocked();
                }}
              />
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  previewCard: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  previewIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
  },
  previewCopy: {
    flex: 1,
    gap: 2,
  },
  previewEyebrow: {
    color: Colors.active,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  previewTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  previewSummary: {
    color: Colors.secondaryText,
    fontSize: 11,
    lineHeight: 15,
  },
  previewAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  previewActionText: {
    color: Colors.active,
    fontSize: 11,
    fontWeight: '700',
  },
  modalSafeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalKeyboard: {
    flex: 1,
  },
  modalScreen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalScrollContent: {
    gap: 10,
    alignItems: 'stretch',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  headerIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: Colors.active,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  title: {
    marginTop: 4,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  closeButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: Colors.softSurface,
  },
  placeholderNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 2,
  },
  placeholderNoticeText: {
    flex: 1,
    color: Colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
  editorCard: {
    width: '100%',
    padding: 0,
  },
  editorHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  editorHeadingLeft: {
    flex: 1,
  },
  fieldLabel: {
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  autoFillButton: {
    alignSelf: 'flex-start',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  autoFillButtonText: {
    color: Colors.active,
    fontSize: 11,
    fontWeight: '700',
  },
  autoFillButtonFilled: {
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  autoFillButtonTextFilled: {
    color: Colors.secondaryText,
  },
  modeToggle: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  modeToggleButton: {
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 8,
  },
  modeToggleActive: {
    backgroundColor: Colors.surface,
  },
  modeToggleText: {
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  modeToggleTextActive: {
    color: Colors.text,
  },
  documentInput: {
    width: '100%',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 12,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
    backgroundColor: Colors.background,
    textAlignVertical: 'top',
  },
  markdownCard: {
    width: '100%',
    minHeight: 160,
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  portalButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 15,
    backgroundColor: Colors.softSurface,
  },
  portalCopy: {
    flex: 1,
  },
  portalLabel: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  portalUrl: {
    marginTop: 3,
    color: Colors.active,
    fontSize: 10,
  },
  useButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 14,
    backgroundColor: Colors.active,
  },
  useButtonDisabled: {
    backgroundColor: Colors.inactive,
  },
  useButtonText: {
    color: Colors.background,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
