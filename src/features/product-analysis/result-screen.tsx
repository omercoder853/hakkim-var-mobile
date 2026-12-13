import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import {
  parseProductAnalysisResponse,
  type ProductAnalysisResponse,
} from '@/features/product-analysis/types';

type ProductImage = { label: string; uri: string };
type NutriScoreGrade = keyof typeof Colors.nutriScore;

function buildProductChatMessage(result: ProductAnalysisResponse) {
  const { data } = result;
  const details = [`Ürün: ${data.product_name}`];
  if (data.brand?.trim()) {
    details.push(`Marka: ${data.brand.trim()}`);
  }
  if (data.quantity?.trim()) {
    details.push(`Miktar: ${data.quantity.trim()}`);
  }

  const ingredients = data.ingredients?.raw_text?.trim() || data.ingredients?.items?.join(', ');
  if (ingredients) {
    details.push(`İçindekiler: ${ingredients}`);
  }

  const nutrition = data.nutrition;
  if (typeof nutrition?.energy_kcal_100g === 'number') {
    details.push(`Enerji: ${nutrition.energy_kcal_100g} kcal / 100 g`);
  }
  if (typeof nutrition?.sugars_100g === 'number') {
    details.push(`Şeker: ${nutrition.sugars_100g} g / 100 g`);
  } else if (typeof nutrition?.label_values?.sugars?.value === 'number') {
    const sugar = nutrition.label_values.sugars;
    const sugarUnit =
      sugar.unit || `g / ${nutrition.label_basis || '100 g'}`;
    details.push(`Şeker: ${sugar.value} ${sugarUnit}`);
  }
  if (typeof nutrition?.added_sugars_100g === 'number') {
    details.push(`İlave şeker: ${nutrition.added_sugars_100g} g / 100 g`);
  }
  if (typeof nutrition?.added_sugars_serving === 'number') {
    details.push(`Porsiyonda ilave şeker: ${nutrition.added_sugars_serving} g`);
  }

  const nutriScore = data.health_scores?.nutriscore_grade?.trim().toUpperCase();
  if (nutriScore) {
    details.push(`Nutri-Score: ${nutriScore}`);
  }
  if (data.health_scores?.nutriscore_description?.trim()) {
    details.push(`Nutri-Score açıklaması: ${data.health_scores.nutriscore_description.trim()}`);
  }
  if (data.health_scores?.nova_group !== null && data.health_scores?.nova_group !== undefined) {
    details.push(`NOVA grubu: ${data.health_scores.nova_group}`);
  }
  if (data.health_scores?.nova_description?.trim()) {
    details.push(`NOVA açıklaması: ${data.health_scores.nova_description.trim()}`);
  }

  const lines = [
    'Bu ürünün içindekilerini ve besin değerlerini sade bir dille yorumlar mısın? Nutri-Score ve NOVA bilgisinin ne anlama geldiğini açıkla; yalnızca verilen bilgilere dayan ve kesin olmayan noktaları belirt.',
    '',
    ...details,
  ];
  return lines.join('\n');
}

function getNutriScoreColors(grade?: string) {
  if (grade && Object.prototype.hasOwnProperty.call(Colors.nutriScore, grade)) {
    return Colors.nutriScore[grade as NutriScoreGrade];
  }
  return null;
}

function formatAmount(value: number, unit: string) {
  return `${value} ${unit}`;
}

function getAdditiveLabel(additive: unknown) {
  if (typeof additive === 'string') {
    return additive;
  }
  if (typeof additive === 'object' && additive !== null && 'name' in additive) {
    const name = additive.name;
    if (typeof name === 'string') {
      return name;
    }
  }
  return null;
}

export default function ProductAnalysisResultScreen() {
  const { result: serializedResult } = useLocalSearchParams<{ result?: string }>();
  const result = parseProductAnalysisResponse(serializedResult);
  const [selectedImage, setSelectedImage] = useState<ProductImage | null>(null);
  const [chatLaunchCount, setChatLaunchCount] = useState(0);

  if (!result) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
        <View style={styles.header}>
          <BackButton />
          <Text style={styles.headerTitle}>Ürün sonucu</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Ürün bilgisi açılamadı</Text>
          <Text style={styles.emptyDescription}>
            Sonuç verisi bulunamadı. Barkodu yeniden tarayıp tekrar deneyebilirsiniz.
          </Text>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backAction}>
            <Text style={styles.backActionText}>Barkod taramaya dön</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const { data } = result;
  const openAssistant = () => {
    const nextLaunchCount = chatLaunchCount + 1;
    setChatLaunchCount(nextLaunchCount);
    router.push({
      pathname: '/chat',
      params: {
        initialMessage: buildProductChatMessage(result),
        initialMessageId: `${data.barcode}-${nextLaunchCount}`,
      },
    });
  };
  const frontImageUrl = data.images?.front_url;
  const grade = data.health_scores?.nutriscore_grade?.trim().toUpperCase();
  const scoreColors = getNutriScoreColors(grade);
  const detailImages: ProductImage[] = [
    { label: 'İçindekiler', uri: data.images?.ingredients_url ?? '' },
    { label: 'Besin değerleri', uri: data.images?.nutrition_url ?? '' },
  ].filter((image) => Boolean(image.uri));
  const nutrition = data.nutrition;
  const nutritionRows = [
    { label: 'Enerji', value: nutrition?.energy_kcal_100g, unit: 'kcal / 100 g' },
    { label: 'Şeker', value: nutrition?.sugars_100g, unit: 'g / 100 g' },
    { label: 'İlave şeker', value: nutrition?.added_sugars_100g, unit: 'g / 100 g' },
    { label: 'Porsiyonda ilave şeker', value: nutrition?.added_sugars_serving, unit: 'g' },
  ].filter((row): row is { label: string; value: number; unit: string } =>
    typeof row.value === 'number',
  );
  const labelSugar = nutrition?.label_values?.sugars;
  if (
    typeof labelSugar?.value === 'number' &&
    typeof nutrition?.sugars_100g !== 'number'
  ) {
    nutritionRows.push({
      label: 'Şeker',
      value: labelSugar.value,
      unit: labelSugar.unit || `g / ${nutrition?.label_basis || '100 g'}`,
    });
  }
  const additives = data.safety_alerts?.additives ?? [];

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Ürün sonucu</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.successLabel}>
          <SymbolView
            name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
            size={18}
            tintColor={Colors.success}
          />
          <Text style={styles.successLabelText}>Analiz tamamlandı</Text>
        </View>

        <View style={styles.productCard}>
          <View style={styles.heroImageContainer}>
            {frontImageUrl ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ürün görselini büyüt"
                onPress={() => setSelectedImage({ label: 'Ürün görseli', uri: frontImageUrl })}
                style={styles.heroImagePressable}>
                <Image
                  accessibilityLabel={`${data.product_name} ürün görseli`}
                  contentFit="contain"
                  source={{ uri: frontImageUrl }}
                  style={styles.heroImage}
                  transition={200}
                />
              </Pressable>
            ) : (
              <View style={styles.imagePlaceholder}>
                <SymbolView
                  name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
                  size={44}
                  tintColor={Colors.inactive}
                />
              </View>
            )}
          </View>

          <View style={styles.productInfo}>
            <Text style={styles.eyebrow}>ÜRÜN BİLGİLERİ</Text>
            <Text style={styles.productName}>{data.product_name}</Text>
            {!!data.brand && <Text style={styles.brand}>{data.brand}</Text>}
            <View style={styles.metadataRow}>
              {!!data.quantity && (
                <View style={styles.metadataPill}>
                  <Text style={styles.metadataText}>{data.quantity}</Text>
                </View>
              )}
              <View style={styles.metadataPill}>
                <Text style={styles.metadataText}>Barkod: {data.barcode}</Text>
              </View>
            </View>
            {!!data.categories?.length && (
              <View style={styles.categoryRow}>
                {data.categories.map((category) => (
                  <View key={category} style={styles.categoryPill}>
                    <Text style={styles.categoryText}>{category}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        <View
          style={[
            styles.scoreCard,
            scoreColors ? { backgroundColor: scoreColors.background } : null,
          ]}>
          <View style={styles.scoreTextContainer}>
            <Text
              style={[
                styles.sectionEyebrow,
                scoreColors ? { color: scoreColors.accent } : null,
              ]}>
              NUTRI-SCORE
            </Text>
            <Text style={styles.scoreDescription}>
              {data.health_scores?.nutriscore_description || 'Besin değerlendirmesi bulunmuyor.'}
            </Text>
            {!!nutrition?.label_basis && (
              <Text style={styles.scoreCaption}>Besin etiketi: {nutrition.label_basis}</Text>
            )}
          </View>
          <View
            style={[
              styles.scoreBadge,
              scoreColors ? { backgroundColor: scoreColors.badge } : null,
            ]}>
            <Text
              style={[
                styles.scoreGrade,
                scoreColors ? { color: scoreColors.badgeText } : null,
              ]}>
              {scoreColors ? grade : '—'}
            </Text>
          </View>
        </View>

        <View style={styles.novaCard}>
          <View style={styles.novaBadge}>
            <Text style={styles.novaGroup}>
              {data.health_scores?.nova_group ?? '—'}
            </Text>
          </View>
          <View style={styles.novaTextContainer}>
            <Text style={styles.novaTitle}>NOVA grubu</Text>
            <Text style={styles.novaDescription}>
              {data.health_scores?.nova_description ||
                (data.health_scores?.nova_group != null
                  ? 'İşlenme bilgisi mevcut.'
                  : 'İşlenme bilgisi bulunmuyor.')}
            </Text>
          </View>
        </View>

        {nutritionRows.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Besin değerleri</Text>
            <View style={styles.nutritionCard}>
              {nutritionRows.map((row, index) => (
                <View
                  key={row.label}
                  style={[
                    styles.nutritionRow,
                    index < nutritionRows.length - 1 ? styles.nutritionRowBorder : null,
                  ]}>
                  <Text style={styles.nutritionLabel}>{row.label}</Text>
                  <Text style={styles.nutritionValue}>
                    {formatAmount(row.value, row.unit)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {!!data.ingredients && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İçindekiler</Text>
            <View style={styles.ingredientsCard}>
              <Text style={styles.ingredientsText}>
                {data.ingredients.raw_text ||
                  data.ingredients.items?.join(', ') ||
                  'İçindekiler bilgisi bulunmuyor.'}
              </Text>
            </View>
          </View>
        )}

        {detailImages.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ürün etiketleri</Text>
            <View style={styles.detailImagesRow}>
              {detailImages.map((image) => (
                <Pressable
                  key={image.label}
                  accessibilityRole="button"
                  accessibilityLabel={`${image.label} görselini büyüt`}
                  onPress={() => setSelectedImage(image)}
                  style={styles.detailImageCard}>
                  <Text style={styles.detailImageTitle}>{image.label}</Text>
                  <Image
                    accessibilityLabel={`${image.label} görseli`}
                    contentFit="contain"
                    source={{ uri: image.uri }}
                    style={styles.detailImage}
                    transition={200}
                  />
                  <Text style={styles.zoomHint}>Dokunup büyütün</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {!!data.safety_alerts && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Güvenlik bilgileri</Text>
            <View style={styles.safetyCard}>
              <Text style={styles.safetyCount}>
                {data.safety_alerts.additives_count ?? additives.length} katkı maddesi
              </Text>
              {additives.length > 0 ? (
                additives.map((additive, index) => (
                  <Text key={`${getAdditiveLabel(additive) ?? 'additive'}-${index}`} style={styles.safetyItem}>
                    {getAdditiveLabel(additive) ?? 'Katkı maddesi'}
                  </Text>
                ))
              ) : (
                <Text style={styles.safetyDescription}>Tespit edilen katkı maddesi bulunmuyor.</Text>
              )}
            </View>
          </View>
        )}

        <View style={styles.assistantCard}>
          <View style={styles.assistantCardHeader}>
            <View style={styles.assistantIcon}>
              <Ionicons name="sparkles" size={19} color={Colors.modules.productAnalysis.accent} />
            </View>
            <View style={styles.assistantCopy}>
              <Text style={styles.assistantTitle}>
                Bu ürün hakkında daha fazlasını öğrenmek ister misin?
              </Text>
              <Text style={styles.assistantDescription}>
                Ürün bilgilerini asistanla birlikte değerlendirebilirsin.
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openAssistant}
            style={({ pressed }) => [styles.assistantButton, pressed && styles.assistantButtonPressed]}>
            <Text style={styles.assistantButtonText}>Asistanla konuş</Text>
            <Ionicons name="arrow-forward" size={17} color={Colors.background} />
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedImage(null)}
        transparent
        visible={selectedImage !== null}>
        <View style={styles.imageModal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Görseli kapat"
            onPress={() => setSelectedImage(null)}
            style={styles.modalCloseButton}>
            <SymbolView
              name={{ ios: 'xmark', android: 'close', web: 'close' }}
              size={22}
              tintColor={Colors.surface}
            />
          </Pressable>
          {selectedImage && (
            <View style={styles.modalImageContent}>
              <Text style={styles.modalImageTitle}>{selectedImage.label}</Text>
              <Image
                accessibilityLabel={`Büyütülmüş ${selectedImage.label.toLowerCase()}`}
                contentFit="contain"
                source={{ uri: selectedImage.uri }}
                style={styles.modalImage}
                transition={150}
              />
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function BackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Geri dön"
      hitSlop={12}
      onPress={() => router.back()}
      style={styles.backButton}>
      <SymbolView
        name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
        size={21}
        tintColor={Colors.active}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 44,
    justifyContent: 'center',
  },
  headerTitle: {
    marginLeft: 8,
    color: Colors.active,
    fontSize: 16,
    fontWeight: '700',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 32,
  },
  successLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 14,
  },
  successLabelText: {
    color: Colors.success,
    fontSize: 14,
    fontWeight: '700',
  },
  productCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: Colors.surface,
  },
  heroImageContainer: {
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: Colors.softSurface,
  },
  heroImagePressable: {
    width: '100%',
    height: '100%',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    padding: 20,
  },
  eyebrow: {
    marginBottom: 7,
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  productName: {
    color: Colors.text,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '700',
  },
  brand: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 15,
  },
  metadataRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  metadataPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.active,
  },
  metadataText: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.modules.productAnalysis.tint,
  },
  categoryText: {
    color: Colors.modules.productAnalysis.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  scoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 14,
    padding: 18,
    borderRadius: 18,
    backgroundColor: Colors.healthScoreBackground,
  },
  scoreTextContainer: {
    flex: 1,
  },
  sectionEyebrow: {
    marginBottom: 6,
    color: Colors.healthScoreText,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  scoreDescription: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  scoreCaption: {
    marginTop: 5,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  scoreBadge: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.healthScoreBadgeBackground,
  },
  scoreGrade: {
    color: Colors.healthScoreText,
    fontSize: 28,
    fontWeight: '800',
  },
  novaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.novaGroup.background,
    borderRadius: 16,
    backgroundColor: Colors.novaGroup.background,
  },
  novaBadge: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.novaGroup.badge,
  },
  novaGroup: {
    color: Colors.novaGroup.badgeText,
    fontSize: 22,
    fontWeight: '800',
  },
  novaTextContainer: {
    flex: 1,
  },
  novaTitle: {
    color: Colors.novaGroup.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  novaDescription: {
    marginTop: 3,
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  nutritionCard: {
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  nutritionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  nutritionRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  nutritionLabel: {
    flex: 1,
    color: Colors.secondaryText,
    fontSize: 14,
  },
  nutritionValue: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  ingredientsCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  ingredientsText: {
    color: Colors.secondaryText,
    fontSize: 14,
    lineHeight: 22,
  },
  detailImagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailImageCard: {
    flex: 1,
    minWidth: 145,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  detailImageTitle: {
    marginBottom: 8,
    color: Colors.active,
    fontSize: 13,
    fontWeight: '700',
  },
  detailImage: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  zoomHint: {
    marginTop: 7,
    color: Colors.secondaryText,
    fontSize: 11,
    textAlign: 'center',
  },
  safetyCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  safetyCount: {
    marginBottom: 8,
    color: Colors.active,
    fontSize: 14,
    fontWeight: '700',
  },
  safetyItem: {
    marginTop: 5,
    color: Colors.secondaryText,
    fontSize: 14,
  },
  safetyDescription: {
    color: Colors.secondaryText,
    fontSize: 13,
  },
  assistantCard: {
    marginTop: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.modules.productAnalysis.accent,
    borderRadius: 18,
    backgroundColor: Colors.modules.productAnalysis.tint,
  },
  assistantCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  assistantIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.surface,
  },
  assistantCopy: {
    flex: 1,
  },
  assistantTitle: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
  assistantDescription: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 17,
  },
  assistantButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 14,
    borderRadius: 13,
    backgroundColor: Colors.modules.productAnalysis.accent,
  },
  assistantButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  assistantButtonPressed: {
    opacity: 0.78,
  },
  imageModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 72,
    paddingBottom: 24,
    backgroundColor: Colors.overlay,
  },
  modalCloseButton: {
    position: 'absolute',
    top: 24,
    right: 20,
    zIndex: 1,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  modalImageContent: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignItems: 'center',
  },
  modalImageTitle: {
    marginBottom: 16,
    color: Colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  modalImage: {
    flex: 1,
    width: '100%',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  backAction: {
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.active,
  },
  backActionText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
});
