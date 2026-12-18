import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { LegalTipCard } from './components/LegalTipCard';
import { getSavedLegalTips, removeSavedLegalTip } from './storage';
import type { SavedLegalTip } from './types';

export default function SavedLegalTipsLayout() {
  const { showToast } = useFeedback();
  const [savedTips, setSavedTips] = useState<SavedLegalTip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;

    getSavedLegalTips()
      .then((tips) => {
        if (isMounted) {
          setSavedTips(
            Object.values(tips).sort(
              (first, second) => Date.parse(second.savedAt) - Date.parse(first.savedAt),
            ),
          );
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          showToast(
            'Kayıtlar yüklenemedi',
            error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
            'danger',
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [showToast]);

  const handleRemove = async (index: number) => {
    setRemovingIndex(index);
    try {
      await removeSavedLegalTip(index);
      setSavedTips((previousTips) => previousTips.filter((tip) => tip.index !== index));
      showToast('Kayıt kaldırıldı', 'Kanun kayıtlı listenizden silindi.', 'success');
    } catch (error) {
      showToast(
        'Kayıt silinemedi',
        error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
        'danger',
      );
    } finally {
      setRemovingIndex(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Profile dön"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor={Colors.active}
          />
        </Pressable>
        <Text style={styles.title}>Kaydettiğim Bilgiler</Text>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.active} />
        </View>
      ) : (
        <FlatList
          data={savedTips}
          keyExtractor={(tip) => String(tip.index)}
          contentContainerStyle={[
            styles.listContent,
            savedTips.length === 0 && styles.emptyListContent,
          ]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <SymbolView
                name={{ ios: 'bookmark', android: 'bookmark_border', web: 'bookmark_border' }}
                size={32}
                tintColor={Colors.inactive}
              />
              <Text style={styles.emptyTitle}>Henüz kaydettiğin bir bilgi kartı yok</Text>
              <Text style={styles.emptyDescription}>
                Ana sayfadaki hukuk bilgilerini kaydettiğinde burada görebilirsin.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.cardContainer}>
              <LegalTipCard
                item={item.item}
                isSaved
                isSaving={removingIndex === item.index}
                onToggleSave={() => void handleRemove(item.index)}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  title: {
    flex: 1,
    color: Colors.active,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '700',
  },
  listContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  cardContainer: {
    marginBottom: 14,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  emptyTitle: {
    marginTop: 14,
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: 6,
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
