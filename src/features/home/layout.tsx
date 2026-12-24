import { useEffect, useState } from 'react';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { FeaturedSection } from './components/FeaturedSection';
import { HEADER_SEAM_COLOR, HomeBanner, HomeHeader } from './components/HomeBanner';
import NewCaseButton from './components/newCaseButton';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import legalTips from '@/data/legalTips.json';
import { LegalTipCard } from '@/features/legal-tips/components/LegalTipCard';
import { getSavedLegalTips, removeSavedLegalTip, saveLegalTip } from '@/features/legal-tips/storage';

export default function HomeLayout() {
  const isFocused = useIsFocused();
  const { user } = useAuth();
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
    <View style={styles.container}>
      {isFocused ? <StatusBar style="light" animated /> : null}

      <HomeHeader />

      <View style={styles.scrollArea}>
        <View
          pointerEvents="none"
          style={styles.topOverscrollBackdrop}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          <View style={styles.bannerActionSection}>
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, styles.bannerActionGradient]}
            />
            <HomeBanner userName={user?.full_name} />

            <View style={styles.body}>
              <View style={styles.newCaseSection}>
                <NewCaseButton onPress={() => router.push('/chat')} />
              </View>
            </View>
          </View>

          <View style={styles.body}>
            <View style={styles.tipSection}>
              <Text style={styles.sectionTitle}>Günün Hukuk Bilgisi</Text>
              <LegalTipCard
                item={tip}
                isSaved={isSaved}
                isSaving={isSaving || isCheckingSaved}
                onToggleSave={() => void handleToggleSave()}
                showIllustration
              />
            </View>

            <FeaturedSection />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topOverscrollBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: HEADER_SEAM_COLOR,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.background,
    paddingBottom: 28,
  },
  bannerActionSection: {
    position: 'relative',
    width: '100%',
  },
  bannerActionGradient: {
    backgroundImage: `linear-gradient(to bottom, ${HEADER_SEAM_COLOR} 0%, ${HEADER_SEAM_COLOR} 18%, #654538 42%, #806252 60%, #B99E8D 80%, ${Colors.background} 100%)`,
  },
  body: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  newCaseSection: {
    marginTop: 6,
  },
  tipSection: {
    marginTop: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    color: Colors.active,
    fontSize: 19,
    fontWeight: '700',
  },
});
