import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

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
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>HESABIN</Text>
        <Text style={styles.title}>Profil</Text>
        <Text style={styles.subtitle}>
          Kişisel bilgilerini, güvenlik tercihlerini ve hesap ayarlarını yönet.
        </Text>

        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.full_name, user?.email)}</Text>
          </View>
          <View style={styles.identityCopy}>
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
      </ScrollView>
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
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 28,
  },
  eyebrow: {
    color: Colors.secondaryText,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    marginTop: 5,
    color: Colors.active,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 6,
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 20,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 19,
    backgroundColor: Colors.surface,
  },
  avatar: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.softSurface,
  },
  avatarText: {
    color: Colors.active,
    fontSize: 18,
    fontWeight: '700',
  },
  identityCopy: {
    flex: 1,
    marginLeft: 13,
  },
  name: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  email: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  verifiedMark: {
    marginLeft: 8,
  },
  menuCard: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  menuRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 16,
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
    marginLeft: 69,
    backgroundColor: Colors.border,
  },
  logoutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 22,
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
