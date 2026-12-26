import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import type { KnowledgeArticle } from '../articles';

export function KnowledgeArticleCard({
  article,
  onPress,
  compact = false,
}: {
  article: KnowledgeArticle;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, compact && styles.compactCard, pressed && styles.pressed]}>
      <View style={styles.copy}>
        <Text style={styles.title}>{article.title}</Text>
        {!compact ? <Text style={styles.description}>{article.description}</Text> : null}
      </View>
      <View style={styles.arrow}>
        <Ionicons name="arrow-forward" size={17} color={Colors.active} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 17,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  compactCard: {
    minHeight: 76,
    paddingVertical: 13,
  },
  copy: {
    flex: 1,
    gap: 5,
  },
  title: {
    color: Colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  description: {
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  arrow: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#F5EFE6',
  },
  pressed: {
    opacity: 0.72,
  },
});
