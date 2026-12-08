import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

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
