import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';

export default function AboutScreen() {
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ProfileHeader
        title="Uygulama Hakkında"
        subtitle="Kullanım rehberi ve sürüm bilgileri"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.brandCard}>
          <View style={styles.brandIcon}>
            <Ionicons name="shield-checkmark" size={26} color={Colors.background} />
          </View>
          <Text style={styles.appName}>Hakkım Var</Text>
          <Text style={styles.appTagline}>Haklarınız için akıllı hukuki asistan</Text>
          <View style={styles.versionPill}>
            <Text style={styles.versionText}>Sürüm {version}</Text>
          </View>
        </View>

        <View style={styles.placeholderCard}>
          <View style={styles.placeholderIcon}>
            <Ionicons name="book-outline" size={22} color={Colors.active} />
          </View>
          <Text style={styles.placeholderTitle}>Kullanım Rehberi Hazırlanıyor</Text>
          <Text style={styles.placeholderBody}>
            Uygulamanın nasıl kullanılacağına, hukuki analiz adımlarına ve veri gizliliği esaslarına dair detaylı bilgilendirme yakında burada yer alacaktır.
          </Text>
        </View>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 16,
  },
  brandCard: {
    alignItems: 'center',
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
  },
  brandIcon: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.active,
  },
  appName: {
    marginTop: 14,
    color: Colors.active,
    fontSize: 20,
    fontWeight: '700',
  },
  appTagline: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 13,
  },
  versionPill: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.softSurface,
  },
  versionText: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '600',
  },
  placeholderCard: {
    alignItems: 'center',
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
  },
  placeholderIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Colors.softSurface,
  },
  placeholderTitle: {
    marginTop: 14,
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  placeholderBody: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});
