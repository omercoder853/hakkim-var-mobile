import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const appLogo = require('../../../../assets/hakkım_var_logo.png');
const bannerHammerIcon = require('../../../../assets/hakkım_var_banner_icon.png');

export const BANNER_TOP_COLOR = '#553126';
export const HEADER_SEAM_COLOR = '#553126';

type HomeBannerProps = {
  userName?: string | null;
};

function getFirstName(fullName?: string | null): string | null {
  const firstWord = fullName?.trim().split(/\s+/).find(Boolean);
  return firstWord ?? null;
}

export function HomeHeader() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.header}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.headerGradient]} />
      <View style={[styles.headerInner, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.brand}>
            <View style={styles.logoFrame}>
              <Image
                source={appLogo}
                contentFit="contain"
                style={styles.logoImage}
                accessibilityLabel="Hakkım Var logosu"
              />
            </View>
            <View style={styles.brandCopy}>
              <Text style={styles.brandName}>Hakkım Var</Text>
              <Text style={styles.brandTagline}>Tüketici Hakları Asistanı</Text>
            </View>
          </View>

          <View accessible accessibilityLabel="Bildirimler" style={styles.notificationButton}>
            <Ionicons name="notifications-outline" size={20} color="#FFFBF5" />
          </View>
        </View>
      </View>
    </View>
  );
}

export function HomeBanner({ userName }: HomeBannerProps) {
  const firstName = getFirstName(userName);
  const greeting = firstName ? `Merhaba ${firstName},` : 'Merhaba,';

  return (
    <View style={styles.banner}>
      <Image
        source={bannerHammerIcon}
        contentFit="contain"
        style={styles.hammerImage}
        accessible={false}
      />

      <View style={styles.inner}>
        <View style={styles.heroCopy}>
          <Text
            style={styles.greeting}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}>
            {greeting}
          </Text>
          <Text style={styles.subtitle}>
            Haklarını öğren, sorunlarını analiz et ve çözüm adımlarını birlikte planlayalım.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    backgroundColor: BANNER_TOP_COLOR,
    zIndex: 10,
  },
  headerGradient: {
    backgroundImage: `linear-gradient(to bottom, ${BANNER_TOP_COLOR} 0%, ${HEADER_SEAM_COLOR} 100%)`,
  },
  headerInner: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoFrame: {
    width: 40,
    height: 40,
    borderRadius: 11,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 240, 0.2)',
    backgroundColor: '#3B2319',
  },
  logoImage: {
    width: 52,
    height: 52,
  },
  brandCopy: {
    justifyContent: 'center',
  },
  brandName: {
    color: '#FFFBF5',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  brandTagline: {
    color: 'rgba(255, 244, 232, 0.78)',
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '500',
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  banner: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  hammerImage: {
    position: 'absolute',
    right: -88,
    bottom: -10,
    width: 248,
    height: 165,
    opacity: 0.34,
  },
  inner: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 42,
  },
  heroCopy: {
    paddingRight: '26%',
  },
  greeting: {
    color: '#FFFDF9',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 8,
    color: 'rgba(255, 246, 236, 0.9)',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
});
