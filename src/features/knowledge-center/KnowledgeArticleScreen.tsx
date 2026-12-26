import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Markdown from 'react-native-markdown-display';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { KnowledgeArticleCard } from './components/KnowledgeArticleCard';
import { useKnowledgeArticles } from './useKnowledgeArticles';

export default function KnowledgeArticleScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { articles, isLoading, error, reload } = useKnowledgeArticles();
  const [linkError, setLinkError] = useState<string | null>(null);
  const article = useMemo(
    () => articles.find((item) => item.slug === slug),
    [articles, slug],
  );

  const openSource = async (url: string) => {
    setLinkError(null);
    try {
      await Linking.openURL(url);
    } catch (openError) {
      setLinkError(openError instanceof Error ? openError.message : 'Bağlantı açılamadı.');
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityLabel="Bilgi Merkezi'ne dön"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={21} color={Colors.active} />
        </Pressable>
        <Text style={styles.topBarTitle}>Bilgi Merkezi</Text>
        <View style={styles.topBarSpacer} />
      </View>

      {isLoading ? (
        <View style={styles.state}>
          <Ionicons name="hourglass-outline" size={25} color={Colors.active} />
          <Text style={styles.stateText}>Hukuki içerik yükleniyor...</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Ionicons name="alert-circle-outline" size={25} color={Colors.danger} />
          <Text style={styles.stateTitle}>İçerik yüklenemedi</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable onPress={() => void reload()} style={styles.retryButton}>
            <Text style={styles.retryText}>Yeniden dene</Text>
          </Pressable>
        </View>
      ) : !article ? (
        <View style={styles.state}>
          <Ionicons name="document-text-outline" size={27} color={Colors.secondaryText} />
          <Text style={styles.stateTitle}>İçerik bulunamadı</Text>
          <Text style={styles.stateText}>
            Bu hukuki bilgi kaldırılmış veya bağlantısı değişmiş olabilir.
          </Text>
          <Pressable onPress={() => router.replace('/knowledge-center')} style={styles.retryButton}>
            <Text style={styles.retryText}>Bilgi Merkezi&apos;ne dön</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <Text style={styles.title}>{article.title}</Text>
            <Text style={styles.description}>{article.description}</Text>
            <Text style={styles.updatedAt}>
              Son güncelleme: {new Date(`${article.updatedAt}T12:00:00`).toLocaleDateString('tr-TR')}
            </Text>

            <View style={styles.notice}>
              <Ionicons name="information-circle-outline" size={20} color={Colors.active} />
              <Text style={styles.noticeText}>
                Bu içerik genel bilgilendirme amaçlıdır; somut olay için hukuki danışmanlık yerine geçmez.
              </Text>
            </View>

            <View style={styles.markdownCard}>
              <Markdown style={markdownStyles}>{article.markdown}</Markdown>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Resmî kaynak bağlantıları</Text>
              <View style={styles.sourceList}>
                {article.sources.map((source) => (
                  <Pressable
                    key={source.url}
                    accessibilityRole="link"
                    onPress={() => void openSource(source.url)}
                    style={({ pressed }) => [styles.sourceButton, pressed && styles.pressed]}>
                    <View style={styles.sourceIcon}>
                      <Ionicons name="open-outline" size={17} color={Colors.active} />
                    </View>
                    <Text style={styles.sourceText}>{source.title}</Text>
                    <Ionicons name="chevron-forward" size={17} color={Colors.secondaryText} />
                  </Pressable>
                ))}
              </View>
              {linkError ? <Text style={styles.linkError}>{linkError}</Text> : null}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>İlgili hukuki bilgiler</Text>
              <View style={styles.relatedList}>
                {article.relatedSlugs
                  .map((relatedSlug) => articles.find((item) => item.slug === relatedSlug))
                  .filter((related) => related !== undefined)
                  .map((related) => (
                    <KnowledgeArticleCard
                      key={related.slug}
                      article={related}
                      compact
                      onPress={() =>
                        router.push({
                          pathname: '/knowledge-center/[slug]',
                          params: { slug: related.slug },
                        })
                      }
                    />
                  ))}
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const markdownStyles = StyleSheet.create({
  body: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 24,
  },
  heading2: {
    marginTop: 16,
    marginBottom: 7,
    color: Colors.active,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  heading3: {
    marginTop: 13,
    marginBottom: 6,
    color: Colors.active,
    fontSize: 16,
    fontWeight: '700',
  },
  paragraph: {
    marginTop: 4,
    marginBottom: 12,
  },
  bullet_list: {
    marginTop: 3,
    marginBottom: 12,
  },
  ordered_list: {
    marginTop: 3,
    marginBottom: 12,
  },
  list_item: {
    marginBottom: 6,
  },
  strong: {
    color: Colors.text,
    fontWeight: '700',
  },
  link: {
    color: Colors.success,
    textDecorationLine: 'underline',
  },
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    width: '100%',
    maxWidth: 900,
    minHeight: 54,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    backgroundColor: Colors.surface,
  },
  topBarTitle: {
    color: Colors.active,
    fontSize: 15,
    fontWeight: '700',
  },
  topBarSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingBottom: 34,
  },
  content: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  title: {
    marginTop: 4,
    color: Colors.active,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
  },
  description: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 15,
    lineHeight: 23,
  },
  updatedAt: {
    marginTop: 10,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginTop: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#EADCCF',
    borderRadius: 14,
    backgroundColor: '#FBF2E7',
  },
  noticeText: {
    flex: 1,
    color: Colors.active,
    fontSize: 13,
    lineHeight: 19,
  },
  markdownCard: {
    marginTop: 16,
    paddingHorizontal: 17,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  section: {
    marginTop: 25,
  },
  sectionTitle: {
    marginBottom: 11,
    color: Colors.active,
    fontSize: 18,
    fontWeight: '700',
  },
  sourceList: {
    gap: 9,
  },
  sourceButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  sourceIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#F5EFE6',
  },
  sourceText: {
    flex: 1,
    color: Colors.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  linkError: {
    marginTop: 8,
    color: Colors.danger,
    fontSize: 13,
  },
  relatedList: {
    gap: 9,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 28,
  },
  stateTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
    marginTop: 5,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: Colors.active,
  },
  retryText: {
    color: '#FFF9F2',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
