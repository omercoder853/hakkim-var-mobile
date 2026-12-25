import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { HEADER_SEAM_COLOR } from '@/features/home/components/HomeBanner';

const profileBannerIcon = require('../../../../assets/hakkım_var_profile_banner_icon.png');

function getInitials(name: string | null | undefined, email: string | undefined) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length > 1) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase('tr-TR');
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  }
  return email?.[0]?.toLocaleUpperCase('tr-TR') ?? '?';
}

type ProfileMenuItem = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
};

export default function ProfileHomeScreen() {
  const isFocused = useIsFocused();
  const { logout, user } = useAuth();
  const { hideAlert, setAlertLoading, showAlert, showToast } = useFeedback();

  const handleConfirmLogout = () => {
    showAlert(
      'Çıkış Yap',
      'Hesabınızdan çıkış yapmak istediğinize emin misiniz?',
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
          action: hideAlert,
        },
        {
          text: 'Çıkış Yap',
          style: 'danger',
          needLoading: true,
          action: () => {
            void (async () => {
              setAlertLoading(true);
              try {
                await logout();
                hideAlert();
                showToast('Çıkış yapıldı', 'Oturumunuz güvenle kapatıldı.', 'success');
              } catch (error) {
                hideAlert();
                showToast(
                  'Çıkış yapılamadı',
                  error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
                  'danger',
                );
              }
            })();
          },
        },
      ],
    );
  };

  const menuItems: ProfileMenuItem[] = [
    {
      key: 'personal-info',
      icon: 'shield-checkmark-outline',
      title: 'Kişisel Bilgilerim',
      subtitle: 'Hesap bilgileriniz ve şifreli özel alan',
      onPress: () => router.push('/(tabs)/profile/personal-info'),
    },
    {
      key: 'account',
      icon: 'settings-outline',
      title: 'Hesabım',
      subtitle: 'Gizli bilgi şifresi ve hesap ayarları',
      onPress: () => router.push('/(tabs)/profile/account'),
    },
    {
      key: 'saved-legal-tips',
      icon: 'bookmark-outline',
      title: 'Kaydettiğim Bilgiler',
      subtitle: 'Kaydettiğiniz hukuk bilgi kartlarına ulaşın',
      onPress: () => router.push('/saved-legal-tips'),
    },
    {
      key: 'about',
      icon: 'information-circle-outline',
      title: 'Uygulama Hakkında',
      subtitle: 'Kullanım rehberi ve uygulama bilgileri',
      onPress: () => router.push('/(tabs)/profile/about'),
    },
  ];

  const name = user?.full_name?.trim() || 'Kullanıcı';

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {isFocused ? <StatusBar style="light" animated /> : null}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroSection}>
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.heroGradient]}
          />
          <Image
            source={profileBannerIcon}
            contentFit="contain"
            style={styles.heroIcon}
            accessible={false}
          />
          <View style={styles.heroInner}>
            <View style={styles.heroCopy}>
              <Text style={styles.eyebrow}>HESABIN</Text>
              <Text style={styles.title}>Profil</Text>
              <Text style={styles.subtitle}>
                Kişisel bilgilerini ve hesap ayarlarını yönet.
              </Text>
            </View>
          </View>

          <View style={styles.heroBody}>
            <View style={styles.identityCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(user?.full_name, user?.email)}</Text>
              </View>
              <View style={styles.identityCopy}>
                <Text style={styles.identityLabel}>HESAP SAHİBİ</Text>
                <Text numberOfLines={1} style={styles.name}>
                  {name}
                </Text>
                <Text numberOfLines={1} style={styles.email}>
                  {user?.email ?? 'E-posta bilgisi yok'}
                </Text>
              </View>
              <View style={styles.verifiedMark}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              </View>
            </View>
          </View>
        </View>

        <View style={styles.contentBody}>
          <Text style={styles.menuSectionTitle}>HESAP VE UYGULAMA</Text>
          <View style={styles.menuCard}>
            {menuItems.map((item, index) => (
              <View key={item.key}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={item.onPress}
                  style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
                  <View style={styles.menuIcon}>
                    <Ionicons name={item.icon} size={19} color={Colors.active} />
                  </View>
                  <View style={styles.menuCopy}>
                    <Text style={styles.menuTitle}>{item.title}</Text>
                    <Text numberOfLines={1} style={styles.menuSubtitle}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.inactive} />
                </Pressable>
              </View>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handleConfirmLogout}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
            <Ionicons name="log-out-outline" size={19} color={Colors.danger} />
            <Text style={styles.logoutText}>Çıkış Yap</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: HEADER_SEAM_COLOR,
  },
  scrollView: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    width: '100%',
    paddingBottom: 28,
  },
  heroSection: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: HEADER_SEAM_COLOR,
  },
  heroGradient: {
    backgroundImage: `linear-gradient(to bottom, ${HEADER_SEAM_COLOR} 0%, ${HEADER_SEAM_COLOR} 18%, #654538 42%, #806252 60%, #B99E8D 80%, ${Colors.background} 100%)`,
  },
  heroIcon: {
    position: 'absolute',
    right: -48,
    bottom: 92,
    width: 260,
    height: 174,
    opacity: 0.42,
  },
  heroInner: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
  },
  heroCopy: {
    paddingRight: '26%',
  },
  heroBody: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  contentBody: {
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
    paddingHorizontal: 22,
  },
  eyebrow: {
    color: '#F2D7C3',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    marginTop: 4,
    color: '#FFFDF9',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 8,
    color: 'rgba(255, 246, 236, 0.9)',
    fontSize: 15,
    lineHeight: 19,
    maxWidth:160
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#EAD9C8',
    borderRadius: 29,
    backgroundColor: '#F7F1EB',
  },
  avatarText: {
    color: Colors.active,
    fontSize: 18,
    fontWeight: '700',
  },
  identityCopy: {
    flex: 1,
    minWidth: 0,
  },
  identityLabel: {
    marginBottom: 3,
    color: Colors.secondaryText,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  name: {
    color: Colors.text,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
  },
  email: {
    marginTop: 3,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  verifiedMark: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: Colors.profile.unlockedBadgeBg,
  },
  menuSectionTitle: {
    marginBottom: 4,
    color: Colors.secondaryText,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  menuCard: {
    width: '100%',
  },
  menuRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 12,
  },
  menuIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.softSurface,
  },
  menuCopy: {
    flex: 1,
  },
  menuTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  menuSubtitle: {
    marginTop: 3,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 53,
    backgroundColor: Colors.border,
  },
  logoutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 18,
    borderWidth: 1,
    borderColor: Colors.profile.dangerBorder,
    borderRadius: 15,
    backgroundColor: Colors.profile.dangerSurface,
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
