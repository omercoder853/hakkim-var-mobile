import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { PersonalInfoPinModal } from '@/features/profile/components/PersonalInfoPinModal';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';
import { hasPersonalInfoPin } from '@/features/profile/services/sensitiveProfileStorage';

export default function AccountScreen() {
  const { user } = useAuth();
  const { showToast } = useFeedback();
  const { openPinModal } = useLocalSearchParams<{ openPinModal?: string }>();

  const [hasPin, setHasPin] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);

  const userId = user?.id ?? '';

  const loadPinStatus = useCallback(async () => {
    if (!userId) {
      setHasPin(false);
      return;
    }
    const exists = await hasPersonalInfoPin(userId);
    setHasPin(exists);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void loadPinStatus();
    }, [loadPinStatus]),
  );

  const isModalVisible = pinModalVisible || openPinModal === '1';

  const closePinModal = () => {
    setPinModalVisible(false);
    if (openPinModal === '1') {
      router.setParams({ openPinModal: undefined });
    }
  };

  const handleComingSoon = (featureName: string) => {
    showToast(
      featureName,
      'Bu özellik yakında kullanıma açılacaktır.',
      'default',
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ProfileHeader
        title="Hesabım"
        subtitle="Güvenlik ve hesap işlemlerinizi yönetin"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.optionsCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPinModalVisible(true)}
            style={({ pressed }) => [styles.optionRow, pressed && styles.pressed]}>
            <View style={styles.optionIcon}>
              <Ionicons name="key-outline" size={19} color={Colors.active} />
            </View>
            <View style={styles.optionCopy}>
              <Text style={styles.optionTitle}>Gizli Bilgiler Şifresi</Text>
              <Text style={styles.optionSubtitle}>
                {hasPin
                  ? '6 haneli şifrenizi güncelleyin veya sıfırlayın'
                  : 'Kişisel bilgilerim alanı için 6 haneli şifre oluşturun'}
              </Text>
            </View>
            <View
              style={[
                styles.statusPill,
                hasPin ? styles.statusActivePill : styles.statusPendingPill,
              ]}>
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color: hasPin
                      ? Colors.profile.unlockedBadgeText
                      : Colors.profile.warningBadgeText,
                  },
                ]}>
                {hasPin ? 'Oluşturuldu' : 'Oluşturulmadı'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.inactive} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            accessibilityRole="button"
            onPress={() => handleComingSoon('Şifre Değiştir')}
            style={({ pressed }) => [
              styles.optionRow,
              styles.passiveRow,
              pressed && styles.pressed,
            ]}>
            <View style={styles.optionIcon}>
              <Ionicons name="lock-closed-outline" size={19} color={Colors.secondaryText} />
            </View>
            <View style={styles.optionCopy}>
              <Text style={styles.optionTitle}>Şifre Değiştir</Text>
              <Text style={styles.optionSubtitle}>
                Uygulama giriş şifrenizi yenileyin
              </Text>
            </View>
            <View style={styles.comingSoonPill}>
              <Text style={styles.comingSoonText}>Yakında</Text>
            </View>
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            accessibilityRole="button"
            onPress={() => handleComingSoon('Profil Bilgilerini Güncelle')}
            style={({ pressed }) => [
              styles.optionRow,
              styles.passiveRow,
              pressed && styles.pressed,
            ]}>
            <View style={styles.optionIcon}>
              <Ionicons name="create-outline" size={19} color={Colors.secondaryText} />
            </View>
            <View style={styles.optionCopy}>
              <Text style={styles.optionTitle}>Profil Bilgilerini Güncelle</Text>
              <Text style={styles.optionSubtitle}>
                Ad, yaş ve cinsiyet bilgilerinizi düzenleyin
              </Text>
            </View>
            <View style={styles.comingSoonPill}>
              <Text style={styles.comingSoonText}>Yakında</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.dangerSection}>
          <Text style={styles.dangerSectionLabel}>TEHLİKELİ İŞLEMLER</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleComingSoon('Hesabı Sil')}
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
            <View style={styles.deleteLeft}>
              <Ionicons name="trash-outline" size={19} color={Colors.danger} />
              <Text style={styles.deleteText}>Hesabı Sil</Text>
            </View>
            <View style={styles.comingSoonPill}>
              <Text style={styles.comingSoonText}>Yakında</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <PersonalInfoPinModal
        isUpdating={hasPin}
        onClose={closePinModal}
        onSuccess={() => {
          closePinModal();
          void loadPinStatus();
        }}
        visible={isModalVisible}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  optionsCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  optionRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  passiveRow: {
    opacity: 0.78,
  },
  optionIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  optionCopy: {
    flex: 1,
  },
  optionTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  optionSubtitle: {
    marginTop: 3,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 16,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusActivePill: {
    backgroundColor: Colors.profile.unlockedBadgeBg,
  },
  statusPendingPill: {
    backgroundColor: Colors.profile.warningBadgeBg,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  comingSoonPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.profile.comingSoonBg,
  },
  comingSoonText: {
    color: Colors.profile.comingSoonText,
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 68,
    backgroundColor: Colors.border,
  },
  dangerSection: {
    marginTop: 26,
    gap: 10,
  },
  dangerSectionLabel: {
    marginLeft: 4,
    color: Colors.secondaryText,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  deleteButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.profile.dangerBorder,
    borderRadius: 16,
    backgroundColor: Colors.profile.dangerSurface,
  },
  deleteLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deleteText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
