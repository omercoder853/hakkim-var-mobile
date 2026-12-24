import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';

import { Colors } from '@/constants/theme';
import type { LegalTip } from '../types';

const tipIllustration = require('../../../../assets/hakkım_var_günün_bilgisi.png');

type LegalTipCardProps = {
  item: LegalTip;
  isSaved?: boolean;
  isSaving?: boolean;
  onToggleSave?: () => void;
  showIllustration?: boolean;
};

export function LegalTipCard({
  item,
  isSaved = false,
  isSaving = false,
  onToggleSave,
  showIllustration = false,
}: LegalTipCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <View style={styles.card}>
      {showIllustration ? (
        <View style={styles.heroRow}>
          <View style={styles.heroCopy}>
            <View style={styles.categoryBadge}>
              <Text style={styles.category}>{item.Kategori}</Text>
            </View>
            <Text style={styles.heroTitle}>{item.Baslik}</Text>
          </View>
          <View style={styles.illustrationFrame}>
            <Image
              source={tipIllustration}
              contentFit="contain"
              style={styles.illustrationImage}
              accessible={false}
            />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.categoryBadge}>
            <Text style={styles.category}>{item.Kategori}</Text>
          </View>
          <Text style={styles.title}>{item.Baslik}</Text>
        </>
      )}
      <Text style={[styles.description, showIllustration && styles.heroDescription]}>
        {item.Aciklama}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        onPress={() => setIsExpanded((expanded) => !expanded)}
        style={({ pressed }) => [styles.detailsToggle, pressed && styles.pressed]}>
        <Text style={styles.detailsToggleText}>
          {isExpanded ? 'Yasal detayları gizle' : 'Yasal dayanak ve madde'}
        </Text>
        <SymbolView
          name={{
            ios: isExpanded ? 'chevron.up' : 'chevron.down',
            android: isExpanded ? 'expand_less' : 'expand_more',
            web: isExpanded ? 'expand_less' : 'expand_more',
          }}
          size={18}
          tintColor={Colors.active}
        />
      </Pressable>

      {isExpanded ? (
        <View style={styles.legalDetails}>
          <Text style={styles.detailLabel}>Yasal dayanak</Text>
          <Text style={styles.detailText}>{item.Yasal_Dayanak}</Text>
          <Text style={[styles.detailLabel, styles.articleLabel]}>Madde ve ilgili hüküm</Text>
          <Text style={styles.detailText}>{item.Madde_ve_Ilgili_Hukum}</Text>
        </View>
      ) : null}

      {onToggleSave ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isSaving }}
          disabled={isSaving}
          onPress={onToggleSave}
          style={({ pressed }) => [
            styles.saveButton,
            isSaved && styles.savedButton,
            (pressed || isSaving) && styles.pressed,
          ]}>
          <SymbolView
            name={{
              ios: isSaved ? 'bookmark.fill' : 'bookmark',
              android: isSaved ? 'bookmark' : 'bookmark_border',
              web: isSaved ? 'bookmark' : 'bookmark_border',
            }}
            size={18}
            tintColor={isSaved ? Colors.success : Colors.active}
          />
          <Text style={[styles.saveButtonText, isSaved && styles.savedButtonText]}>
            {isSaving ? 'Kaydediliyor...' : isSaved ? 'Kaydedildi' : 'Bilgiyi kaydet'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.softSurface,
  },
  category: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '700',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
  },
  heroTitle: {
    marginTop: 10,
    color: Colors.text,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  heroDescription: {
    marginTop: 10,
  },
  illustrationFrame: {
    width: 92,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  illustrationImage: {
    width: 156,
    height: 104,
  },
  title: {
    marginTop: 14,
    color: Colors.text,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '700',
  },
  description: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 15,
    lineHeight: 23,
  },
  detailsToggle: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  detailsToggleText: {
    color: Colors.active,
    fontSize: 14,
    fontWeight: '700',
  },
  legalDetails: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
  },
  detailLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  articleLabel: {
    marginTop: 12,
  },
  detailText: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 20,
  },
  saveButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    backgroundColor: Colors.background,
  },
  savedButton: {
    borderColor: Colors.success,
    backgroundColor: '#F0F5F1',
  },
  saveButtonText: {
    color: Colors.active,
    fontSize: 14,
    fontWeight: '700',
  },
  savedButtonText: {
    color: Colors.success,
  },
  pressed: {
    opacity: 0.72,
  },
});
