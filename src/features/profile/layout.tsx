import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { FeaturePage } from '@/features/shared/feature-page';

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

  return (
    <FeaturePage title="Profil">
      <View style={styles.profileContent}>
        {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/saved-legal-tips')}
          style={({ pressed }) => [styles.savedTipsButton, pressed && styles.pressed]}>
          <View style={styles.savedTipsIcon}>
            <SymbolView
              name={{ ios: 'bookmark.fill', android: 'bookmark', web: 'bookmark' }}
              size={20}
              tintColor={Colors.active}
            />
          </View>
          <Text style={styles.savedTipsText}>Kaydettiğim Kanunlar</Text>
          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={18}
            tintColor={Colors.secondaryText}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isLoggingOut}
          onPress={handleLogout}
          style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={Colors.danger} />
          ) : (
            <Text style={styles.logoutText}>Çıkış yap</Text>
          )}
        </Pressable>
      </View>
    </FeaturePage>
  );
}

const styles = StyleSheet.create({
  profileContent: {
    gap: 18,
    marginTop: 24,
  },
  email: {
    color: Colors.secondaryText,
    fontSize: 15,
  },
  savedTipsButton: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  savedTipsIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
  },
  savedTipsText: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  logoutButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
