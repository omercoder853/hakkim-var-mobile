import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';
import { SensitiveInfoForm } from '@/features/profile/components/SensitiveInfoForm';
import { UnlockPinModal } from '@/features/profile/components/UnlockPinModal';
import {
  EMPTY_SENSITIVE_INFO,
  getSensitivePersonalInfo,
  hasPersonalInfoPin,
  hasSensitivePersonalInfo,
  saveSensitivePersonalInfo,
  type SensitivePersonalInfo,
} from '@/features/profile/services/sensitiveProfileStorage';

export default function PersonalInfoScreen() {
  const { user } = useAuth();
  const { hideAlert, showAlert, showToast } = useFeedback();

  const [hasPin, setHasPin] = useState(false);
  const [hasSavedData, setHasSavedData] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [unlockedData, setUnlockedData] = useState<SensitivePersonalInfo | null>(null);
  const [unlockModalVisible, setUnlockModalVisible] = useState(false);

  const userId = user?.id ?? '';

  const lockVault = useCallback(() => {
    setIsUnlocked(false);
    setUnlockedData(null);
    setUnlockModalVisible(false);
  }, []);

  const refreshVaultStatus = useCallback(async () => {
    if (!userId) {
      setHasPin(false);
      setHasSavedData(false);
      setIsCheckingStatus(false);
      return;
    }

    setIsCheckingStatus(true);
    try {
      const [pinExists, dataExists] = await Promise.all([
        hasPersonalInfoPin(userId),
        hasSensitivePersonalInfo(userId),
      ]);
      setHasPin(pinExists);
      setHasSavedData(dataExists);
    } finally {
      setIsCheckingStatus(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void refreshVaultStatus();
      return () => {
        lockVault();
      };
    }, [lockVault, refreshVaultStatus]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        lockVault();
      }
    });
    return () => subscription.remove();
  }, [lockVault]);

  const promptCreatePin = () => {
    showAlert(
      'Gizli Bilgi Şifresi Oluşturulmamış',
      'Hassas kişisel bilgilerinizi görüntüleyebilmek veya ekleyebilmek için önce 6 haneli bir şifre oluşturmanız gerekir. Hesabım menüsüne gitmek ister misiniz?',
      [
        {
          text: 'Hayır',
          style: 'cancel',
          action: hideAlert,
        },
        {
          text: 'Evet, Oluştur',
          style: 'default',
          action: () => {
            hideAlert();
            router.push({
              pathname: '/(tabs)/profile/account',
              params: { openPinModal: '1' },
            });
          },
        },
      ],
    );
  };

  const handleOpenUnlock = async () => {
    if (!userId || isCheckingStatus) {
      return;
    }

    const pinExists = await hasPersonalInfoPin(userId);
    setHasPin(pinExists);

    if (!pinExists) {
      promptCreatePin();
      return;
    }

    setUnlockModalVisible(true);
  };

  const handleUnlocked = async () => {
    setUnlockModalVisible(false);
    if (!userId) {
      return;
    }

    const stored = await getSensitivePersonalInfo(userId);
    setUnlockedData(stored ?? EMPTY_SENSITIVE_INFO);
    setIsUnlocked(true);
  };

  const handleSaveSensitiveInfo = async (
    payload: Omit<SensitivePersonalInfo, 'updatedAt'>,
  ) => {
    if (!userId) {
      return;
    }

    const saved = await saveSensitivePersonalInfo(userId, payload);
    if (!saved) {
      showToast(
        'Kaydedilemedi',
        'Bilgileriniz güvenli alana yazılamadı. Lütfen tekrar deneyin.',
        'danger',
      );
      return;
    }

    const updated = await getSensitivePersonalInfo(userId);
    setUnlockedData(updated ?? { ...payload, updatedAt: new Date().toISOString() });
    setHasSavedData(true);
    showToast(
      'Bilgiler kaydedildi',
      'Hassas kişisel bilgileriniz yalnızca bu cihazda güvenle saklandı.',
      'success',
    );
  };

  const genderLabel = user?.gender?.trim()
    ? user.gender.trim().charAt(0).toLocaleUpperCase('tr-TR') + user.gender.trim().slice(1)
    : 'Belirtilmedi';

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ProfileHeader
        title="Kişisel Bilgilerim"
        subtitle="Hesap bilgileriniz ve cihaz içi şifreli alanınız"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View style={styles.cardHeaderIcon}>
                  <Ionicons name="person-outline" size={17} color={Colors.active} />
                </View>
                <View>
                  <Text style={styles.cardTitle}>Hesap Bilgileri</Text>
                  <Text style={styles.cardSubtitle}>Kayıtlı temel profil bilgileriniz</Text>
                </View>
              </View>
              <View style={styles.accountBadge}>
                <Text style={styles.accountBadgeText}>Hesap</Text>
              </View>
            </View>

            <View style={styles.rowsContainer}>
              <AccountInfoRow
                icon="person-circle-outline"
                label="Ad Soyad"
                value={user?.full_name?.trim() || 'Belirtilmedi'}
              />
              <View style={styles.divider} />
              <AccountInfoRow
                icon="mail-outline"
                label="E-posta"
                value={user?.email || 'Belirtilmedi'}
              />
              <View style={styles.divider} />
              <AccountInfoRow
                icon="calendar-outline"
                label="Yaş"
                value={
                  user?.age !== null && user?.age !== undefined ? `${user.age}` : 'Belirtilmedi'
                }
              />
              <View style={styles.divider} />
              <AccountInfoRow icon="people-outline" label="Cinsiyet" value={genderLabel} />
            </View>
          </View>

          <View style={[styles.card, !isUnlocked && styles.lockedCard]}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View
                  style={[
                    styles.cardHeaderIcon,
                    !isUnlocked && styles.lockedIconBox,
                  ]}>
                  <Ionicons
                    name={isUnlocked ? 'shield-checkmark' : 'lock-closed'}
                    size={18}
                    color={Colors.active}
                  />
                </View>
                <View style={styles.headerTextWrap}>
                  <Text style={styles.cardTitle}>Şifreli Kişisel Bilgilerim</Text>
                  <Text style={styles.cardSubtitle}>Yalnızca cihazınızda saklanır</Text>
                </View>
              </View>

              {!isUnlocked ? (
                <View style={styles.lockedBadge}>
                  <Ionicons name="lock-closed-outline" size={12} color={Colors.profile.lockedBadgeText} />
                  <Text style={styles.lockedBadgeText}>Kilitli</Text>
                </View>
              ) : null}
            </View>

            {isUnlocked ? (
              <SensitiveInfoForm
                key={unlockedData?.updatedAt || 'empty'}
                initialData={unlockedData ?? EMPTY_SENSITIVE_INFO}
                onLock={lockVault}
                onSave={handleSaveSensitiveInfo}
              />
            ) : (
              <View style={styles.lockedBody}>
                <View style={styles.privacyBanner}>
                  <Ionicons name="shield-half-outline" size={17} color={Colors.active} />
                  <Text style={styles.privacyText}>
                    Telefon, T.C. Kimlik No, doğum tarihi ve adres bilgileriniz sunucuya veya yapay zeka modellerine gönderilmez; yalnızca cihazınızın güvenli alanında şifreli tutulur.
                  </Text>
                </View>

                <View style={styles.statusRow}>
                  <View
                    style={[
                      styles.statusPill,
                      hasPin ? styles.statusSuccessPill : styles.statusWarningPill,
                    ]}>
                    <Ionicons
                      name={hasPin ? 'key-outline' : 'alert-circle-outline'}
                      size={13}
                      color={
                        hasPin
                          ? Colors.profile.unlockedBadgeText
                          : Colors.profile.warningBadgeText
                      }
                    />
                    <Text
                      style={[
                        styles.statusPillText,
                        {
                          color: hasPin
                            ? Colors.profile.unlockedBadgeText
                            : Colors.profile.warningBadgeText,
                        },
                      ]}>
                      {hasPin ? 'PIN tanımlı' : 'PIN oluşturulmadı'}
                    </Text>
                  </View>

                  <View style={styles.statusPillNeutral}>
                    <Text style={styles.statusNeutralText}>
                      {hasSavedData ? 'Bilgiler kayıtlı' : 'Henüz bilgi girilmedi'}
                    </Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  disabled={isCheckingStatus}
                  onPress={() => {
                    void handleOpenUnlock();
                  }}
                  style={({ pressed }) => [
                    styles.unlockCta,
                    pressed && !isCheckingStatus && styles.pressed,
                    isCheckingStatus && styles.disabled,
                  ]}>
                  {isCheckingStatus ? (
                    <ActivityIndicator size="small" color={Colors.background} />
                  ) : (
                    <>
                      <Ionicons
                        name={hasPin ? 'lock-open-outline' : 'key-outline'}
                        size={18}
                        color={Colors.background}
                      />
                      <Text style={styles.unlockCtaText}>
                        {hasPin
                          ? hasSavedData
                            ? 'Şifre ile Kilidi Aç'
                            : 'Bilgi Eklemek İçin Kilidi Aç'
                          : 'Bilgi Eklemek İçin Şifre Oluştur'}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <UnlockPinModal
        onClose={() => setUnlockModalVisible(false)}
        onForgotPin={() => {
          setUnlockModalVisible(false);
          router.push({
            pathname: '/(tabs)/profile/account',
            params: { openPinModal: '1' },
          });
        }}
        onUnlocked={() => {
          void handleUnlocked();
        }}
        userId={userId}
        visible={unlockModalVisible}
      />
    </SafeAreaView>
  );
}

function AccountInfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={17} color={Colors.secondaryText} />
      </View>
      <View style={styles.infoCopy}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text numberOfLines={2} style={styles.infoValue}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
  },
  lockedCard: {
    backgroundColor: Colors.profile.lockedSurface,
    borderColor: Colors.profile.lockedBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  cardHeaderIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
  },
  lockedIconBox: {
    backgroundColor: Colors.profile.lockedBadgeBg,
  },
  headerTextWrap: {
    flex: 1,
  },
  cardTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  cardSubtitle: {
    marginTop: 2,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  accountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.softSurface,
  },
  accountBadgeText: {
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.profile.lockedBadgeBg,
  },
  lockedBadgeText: {
    color: Colors.profile.lockedBadgeText,
    fontSize: 11,
    fontWeight: '700',
  },
  rowsContainer: {
    marginTop: 10,
  },
  infoRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 6,
  },
  infoIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: Colors.softSurface,
  },
  infoCopy: {
    flex: 1,
  },
  infoLabel: {
    color: Colors.secondaryText,
    fontSize: 11,
  },
  infoValue: {
    marginTop: 2,
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 45,
    backgroundColor: Colors.border,
  },
  lockedBody: {
    marginTop: 14,
    gap: 12,
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  privacyText: {
    flex: 1,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusSuccessPill: {
    backgroundColor: Colors.profile.unlockedBadgeBg,
  },
  statusWarningPill: {
    backgroundColor: Colors.profile.warningBadgeBg,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillNeutral: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusNeutralText: {
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  unlockCta: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 2,
    borderRadius: 14,
    backgroundColor: Colors.active,
  },
  unlockCtaText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.74,
  },
  disabled: {
    opacity: 0.65,
  },
});
