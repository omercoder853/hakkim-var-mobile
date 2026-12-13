import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Markdown, { MarkdownIt } from 'react-native-markdown-display';

import { Colors } from '@/constants/colors';
import type { ChatPetitionDraftAction } from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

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

export default function ChatPetitionDraft({
  action,
}: ChatPetitionDraftProps) {
  const { showToast } = useFeedback();
  const [document, setDocument] = useState(() =>
    [
      action.authority_title ? `# ${action.authority_title}` : '',
      action.subject ? `**KONU:** ${action.subject}` : '',
      action.petition_body,
    ]
      .filter(Boolean)
      .join('\n\n'),
  );
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [isSaving, setIsSaving] = useState(false);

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
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="document-text-outline" size={18} color={Colors.active} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>DÜZENLENEBİLİR PETİSYON TASLAĞI</Text>
          <Text style={styles.title}>İtiraz yazınızı tamamlayın</Text>
        </View>
      </View>

      {action.placeholders.length ? (
        <View style={styles.placeholderNotice}>
          <Ionicons name="information-circle-outline" size={17} color={Colors.toastWarning} />
          <Text style={styles.placeholderNoticeText}>
            Metindeki köşeli parantezli alanları kendinize uygun bilgilerle doldurun.
          </Text>
        </View>
      ) : null}

      <View style={styles.editorCard}>
        <View style={styles.editorHeading}>
          <Text style={styles.fieldLabel}>Dilekçe metni</Text>
          <View style={styles.modeToggle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Markdown önizlemesini göster"
              onPress={() => setViewMode('preview')}
              style={[styles.modeToggleButton, viewMode === 'preview' && styles.modeToggleActive]}>
              <Text style={[styles.modeToggleText, viewMode === 'preview' && styles.modeToggleTextActive]}>
                Önizleme
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dilekçeyi düzenle"
              onPress={() => setViewMode('edit')}
              style={[styles.modeToggleButton, viewMode === 'edit' && styles.modeToggleActive]}>
              <Text style={[styles.modeToggleText, viewMode === 'edit' && styles.modeToggleTextActive]}>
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
            style={styles.documentInput}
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
          style={({ pressed }) => [styles.portalButton, pressed && styles.pressed]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 18,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  headerIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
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
  placeholderNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: '#F7F4EC',
  },
  placeholderNoticeText: {
    flex: 1,
    color: Colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
  editorCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  editorHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  fieldLabel: {
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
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
    height: 380,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 14,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
    backgroundColor: Colors.background,
    textAlignVertical: 'top',
  },
  markdownCard: {
    minHeight: 240,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 14,
    backgroundColor: Colors.background,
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
