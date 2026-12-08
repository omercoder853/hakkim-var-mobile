import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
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

export default function ProfileLayout() {
  const { logout, user } = useAuth();
  const { showToast } = useFeedback();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      showToast('Çıkış yapıldı', 'Oturumunuz güvenle kapatıldı.', 'success');
    } catch (error) {
      showToast(
        'Çıkış yapılamadı',
        error instanceof Error ? error.message : 'Lütfen tekrar deneyin.',
        'danger',
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const name = user?.full_name?.trim() || 'Kullanıcı';
  const gender = user?.gender?.trim();

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>HESABIN</Text>
        <Text style={styles.title}>Profil</Text>
        <Text style={styles.subtitle}>Hesap bilgilerini buradan görüntüleyebilirsin.</Text>

        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.full_name, user?.email)}</Text>
          </View>
          <View style={styles.identityCopy}>
            <Text numberOfLines={1} style={styles.name}>{name}</Text>
            <Text numberOfLines={1} style={styles.email}>{user?.email ?? 'E-posta bilgisi yok'}</Text>
          </View>
          <View style={styles.verifiedMark}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Kişisel bilgiler</Text>
          <ProfileRow
            icon="mail-outline"
            label="E-posta"
            value={user?.email || 'Belirtilmedi'}
          />
          <View style={styles.divider} />
          <ProfileRow
            icon="calendar-outline"
            label="Yaş"
            value={user?.age !== null && user?.age !== undefined ? `${user.age}` : 'Belirtilmedi'}
          />
          <View style={styles.divider} />
          <ProfileRow
            icon="person-outline"
            label="Cinsiyet"
            value={gender ? gender.charAt(0).toLocaleUpperCase('tr-TR') + gender.slice(1) : 'Belirtilmedi'}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={isLoggingOut}
          onPress={() => {
            void handleLogout();
          }}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && !isLoggingOut && styles.pressed,
            isLoggingOut && styles.disabledButton,
          ]}>
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={Colors.danger} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={19} color={Colors.danger} />
              <Text style={styles.logoutText}>Çıkış yap</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileRow({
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
        <Text numberOfLines={2} style={styles.infoValue}>{value}</Text>
      </View>
    </View>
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
  detailsCard: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 19,
    backgroundColor: Colors.surface,
  },
  sectionTitle: {
    marginBottom: 5,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  infoRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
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
    marginTop: 3,
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 45,
    backgroundColor: Colors.border,
  },
  logoutButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 22,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  disabledButton: {
    opacity: 0.65,
  },
});
