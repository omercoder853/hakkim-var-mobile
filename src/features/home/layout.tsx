import { useEffect, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import NewCaseButton from './components/newCaseButton';
import { Colors } from '@/constants/theme';
import { useFeedback } from '@/contextapis/FeedbackContext';
import legalTips from '@/data/legalTips.json';
import { LegalTipCard } from '@/features/legal-tips/components/LegalTipCard';
import { getSavedLegalTips, removeSavedLegalTip, saveLegalTip } from '@/features/legal-tips/storage';

export default function HomeLayout() {
  const { showToast } = useFeedback();
  const [tipIndex] = useState(() => Math.floor(Math.random() * legalTips.length));
  const tip = legalTips[tipIndex];
  const [isSaved, setIsSaved] = useState(false);
  const [isCheckingSaved, setIsCheckingSaved] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    getSavedLegalTips()
      .then((savedTips) => {
        if (isMounted) {
          setIsSaved(Boolean(savedTips[String(tipIndex)]));
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          showToast(
            'Kayıt durumu yüklenemedi',
            error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
            'danger',
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsCheckingSaved(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [showToast, tipIndex]);

  const handleToggleSave = async () => {
    setIsSaving(true);
    try {
      if (isSaved) {
        await removeSavedLegalTip(tipIndex);
        setIsSaved(false);
        showToast('Kayıt kaldırıldı', 'Hukuk bilgisi kayıtlı listenizden silindi.', 'success');
      } else {
        await saveLegalTip(tipIndex, tip);
        setIsSaved(true);
        showToast('Bilgi kaydedildi', 'Hukuk bilgisine profilinizden ulaşabilirsiniz.', 'success');
      }
    } catch (error) {
      showToast(
        'İşlem tamamlanamadı',
        error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
        'danger',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <SymbolView
                name={{ ios: 'checkmark.seal.fill', android: 'verified_user', web: 'verified_user' }}
                size={24}
                tintColor={Colors.background}
              />
            </View>
            <Text style={styles.brandName}>Hakkım Var</Text>
          </View>
          <Text style={styles.title}>Ana sayfa</Text>
          <Text style={styles.subtitle}>
            Tüketici haklarınız için ihtiyacınız olan her şey burada.
          </Text>
        </View>

        <View style={styles.tipSection}>
          <Text style={styles.sectionTitle}>Günün Hukuk Bilgisi</Text>
          <LegalTipCard
            item={tip}
            isSaved={isSaved}
            isSaving={isSaving || isCheckingSaved}
            onToggleSave={() => void handleToggleSave()}
          />
        </View>

        <NewCaseButton onPress={() => router.push('/chat')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 28,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 28,
  },
  logo: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.active,
  },
  brandName: {
    color: Colors.active,
    fontSize: 18,
    fontWeight: '700',
  },
  title: {
    color: Colors.active,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.secondaryText,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 10,
    maxWidth: 360,
  },
  tipSection: {
    marginTop: 28,
    marginBottom: 22,
  },
  sectionTitle: {
    marginBottom: 12,
    color: Colors.active,
    fontSize: 19,
    fontWeight: '700',
  },
});
