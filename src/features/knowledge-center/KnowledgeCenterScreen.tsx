import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { normalizeKnowledgeSearch } from './articles';
import { KnowledgeArticleCard } from './components/KnowledgeArticleCard';
import { useKnowledgeArticles } from './useKnowledgeArticles';

const knowledgeBanner = require('../../../assets/hakkım_var_bilgi_merkezi_banner.png');

export default function KnowledgeCenterScreen() {
  const isFocused = useIsFocused();
  const { articles, isLoading, error, reload } = useKnowledgeArticles();
  const [search, setSearch] = useState('');
  const normalizedSearch = normalizeKnowledgeSearch(search);
  const searchResults = useMemo(
    () =>
      articles.filter((article) => {
        if (!normalizedSearch) {
          return true;
        }
        const searchableText = normalizeKnowledgeSearch(
          `${article.title} ${article.description} ${article.keywords.join(' ')} ${article.markdown}`,
        );
        return searchableText.includes(normalizedSearch);
      }),
    [articles, normalizedSearch],
  );

  const openArticle = (slug: string) => {
    router.push({ pathname: '/knowledge-center/[slug]', params: { slug } });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {isFocused ? <StatusBar style="light" animated /> : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.hero}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.heroGradient]} />
          <View style={styles.heroInner}>
            <Image
              source={knowledgeBanner}
              contentFit="contain"
              style={styles.heroImage}
              accessible={false}
            />
            <View style={styles.heroCopy}>
              <Text style={styles.eyebrow}>HAKKIM VAR · REHBER</Text>
              <Text style={styles.title}>Bilgi Merkezi</Text>
              <Text style={styles.intro}>
                Tüketici hakları ve hukuki süreçler hakkında güvenilir, anlaşılır bilgilere ulaşın.
              </Text>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={21} color={Colors.secondaryText} />
              <TextInput
                accessibilityLabel="Bilgi Merkezi'nde ara"
                onChangeText={setSearch}
                placeholder="Başlık, açıklama veya anahtar kelime ara"
                placeholderTextColor={Colors.secondaryText}
                returnKeyType="search"
                style={styles.searchInput}
                value={search}
              />
              {search ? (
                <Pressable
                  accessibilityLabel="Aramayı temizle"
                  accessibilityRole="button"
                  onPress={() => setSearch('')}
                  hitSlop={10}>
                  <Ionicons name="close-circle" size={20} color={Colors.secondaryText} />
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.sourceNote}>
              Mevzuat ve resmî kurum kaynakları esas alınmıştır.
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {isLoading ? (
            <View style={styles.stateCard}>
              <Ionicons name="hourglass-outline" size={24} color={Colors.active} />
              <Text style={styles.stateText}>Hukuki içerikler yükleniyor...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateCard}>
              <Ionicons name="alert-circle-outline" size={25} color={Colors.danger} />
              <Text style={styles.stateTitle}>İçerikler yüklenemedi</Text>
              <Text style={styles.stateText}>{error}</Text>
              <Pressable onPress={() => void reload()} style={styles.retryButton}>
                <Text style={styles.retryText}>Yeniden dene</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {!search ? (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Öne çıkan hukuki bilgiler</Text>
                    <View style={styles.articleList}>
                      {articles
                        .filter((article) => article.featured)
                        .slice(0, 3)
                        .map((article) => (
                          <KnowledgeArticleCard
                            key={article.slug}
                            article={article}
                            onPress={() => openArticle(article.slug)}
                          />
                        ))}
                    </View>
                  </View>
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Son eklenen içerikler</Text>
                    <View style={styles.articleList}>
                      {articles
                        .slice()
                        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
                        .slice(0, 3)
                        .map((article) => (
                          <KnowledgeArticleCard
                            key={article.slug}
                            article={article}
                            compact
                            onPress={() => openArticle(article.slug)}
                          />
                        ))}
                    </View>
                  </View>
                </>
              ) : null}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {search ? 'Arama sonuçları' : 'Tüm hukuki bilgiler'}
                </Text>
                {searchResults.length ? (
                  <View style={styles.articleList}>
                    {searchResults.map((article) => (
                      <KnowledgeArticleCard
                        key={article.slug}
                        article={article}
                        onPress={() => openArticle(article.slug)}
                      />
                    ))}
                  </View>
                ) : (
                  <View style={styles.stateCard}>
                    <Ionicons name="search-outline" size={27} color={Colors.secondaryText} />
                    <Text style={styles.stateTitle}>Sonuç bulunamadı</Text>
                    <Text style={styles.stateText}>
                      Farklı bir kelime veya anahtar ifade deneyin.
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}

          <Text style={styles.disclaimer}>
            Bilgiler genel bilgilendirme amaçlıdır; hukuki danışmanlık yerine geçmez. Başvuru öncesinde
            mevzuatın güncel hâlini resmî kaynaklardan kontrol edin.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#553126',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.background,
    paddingBottom: 30,
  },
  hero: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#553126',
  },
  heroGradient: {
    backgroundImage: `linear-gradient(to bottom, #553126 0%, #553126 12%, #654538 42%, #806252 72%, #B99E8D 88%, ${Colors.background} 100%)`,
  },
  heroInner: {
    position: 'relative',
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 30,
  },
  heroImage: {
    position: 'absolute',
    top: 5,
    right: -28,
    width: 160,
    height: 180,
    opacity: 0.48,
  },
  heroCopy: {
    maxWidth: 640,
    paddingRight: '27%',
  },
  content: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  eyebrow: {
    color: 'rgba(255, 244, 232, 0.82)',
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  title: {
    marginTop: 6,
    color: '#FFFDF9',
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '800',
  },
  intro: {
    marginTop: 6,
    color: 'rgba(255, 246, 236, 0.9)',
    fontSize: 15,
    lineHeight: 23,
  },
  searchBox: {
    minHeight: 54,
    maxWidth: 680,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 22,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 15,
    backgroundColor: Colors.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: 52,
    color: Colors.text,
    fontSize: 14,
  },
  sourceNote: {
    marginTop: 8,
    color: 'rgba(255, 244, 232, 0.82)',
    fontSize: 12,
  },
  section: {
    marginTop: 25,
  },
  sectionTitle: {
    marginBottom: 12,
    color: Colors.active,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  articleList: {
    gap: 10,
  },
  stateCard: {
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  stateTitle: {
    color: Colors.text,
    fontSize: 16,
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
    minHeight: 42,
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
  disclaimer: {
    marginTop: 28,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.74,
  },
});
