import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';

export function FeaturedSection() {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Öne Çıkanlar</Text>
      <View style={styles.grid}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/knowledge-center')}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
          <View pointerEvents="none" style={styles.cornerAccent} />
          <View style={styles.iconWrap}>
            <Ionicons name="book-outline" size={26} color={Colors.active} />
            <Text style={styles.cardTitle}>Bilgi Merkezi</Text>
          </View>
          <View style={styles.bottomRow}>
            <Text style={styles.cardDescription}>
              Tüketici hakları, iade, garanti ve daha fazlası.
            </Text>
            <View style={styles.arrowBadge}>
              <Ionicons name="arrow-forward" size={14} color="#FFFBF5" />
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    color: Colors.active,
    fontSize: 19,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    padding: 15,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EADCCF',
    backgroundColor: '#FBF2E7',
    backgroundImage: 'linear-gradient(145deg, #FFF9F2 0%, #F5E9DC 100%)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  pressed: {
    opacity: 0.72,
  },
  cornerAccent: {
    position: 'absolute',
    top: -26,
    right: -26,
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(214, 186, 160, 0.28)',
  },
  iconWrap: {
    alignItems: 'center',
    flexDirection:"row",
    gap:15
  },

  cardTitle: {
    color: Colors.active,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 5,
  },
  cardDescription: {
    flex: 1,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 16.5,
  },
  arrowBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#734E3A',
    flexShrink: 0,
  },
});
