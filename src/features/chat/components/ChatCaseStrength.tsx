import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import { useWindowDimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import type {
  ChatCaseStrengthAction,
  ChatCaseStrengthReference,
} from '@/contextapis/ChatContext';

const GAUGE_SEGMENT_COUNT = 61;

function interpolateColor(progress: number) {
  const stops = Colors.caseStrength.gradient;
  const scaledProgress = progress * (stops.length - 1);
  const startIndex = Math.min(Math.floor(scaledProgress), stops.length - 2);
  const segmentProgress = scaledProgress - startIndex;
  const start = stops[startIndex].slice(1);
  const end = stops[startIndex + 1].slice(1);
  const channels = [0, 2, 4].map((offset) => {
    const startValue = Number.parseInt(start.slice(offset, offset + 2), 16);
    const endValue = Number.parseInt(end.slice(offset, offset + 2), 16);
    return Math.round(startValue + (endValue - startValue) * segmentProgress);
  });

  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

const markdownStyle = {
  body: {
    color: Colors.text,
    fontSize: 13,
    lineHeight: 20,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 6,
  },
  heading1: {
    color: Colors.text,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    marginTop: 0,
    marginBottom: 8,
  },
  heading2: {
    color: Colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 6,
  },
  heading3: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 5,
  },
  strong: {
    fontWeight: '700',
  },
  em: {
    fontStyle: 'italic',
  },
  bullet_list: {
    marginBottom: 5,
  },
  ordered_list: {
    marginBottom: 5,
  },
  list_item: {
    marginBottom: 3,
  },
  code_inline: {
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: Colors.softSurface,
  },
};

function MarkdownCopy({ children }: { children: string }) {
  return <Markdown style={markdownStyle}>{children}</Markdown>;
}

function ReferenceChip({
  reference,
  onPress,
}: {
  reference: ChatCaseStrengthReference;
  onPress: (reference: ChatCaseStrengthReference) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Görseli görüntüle: ${reference.name}`}
      onPress={() => onPress(reference)}
      style={({ pressed }) => [styles.referenceChip, pressed && styles.pressed]}>
      <Image source={{ uri: reference.url }} resizeMode="cover" style={styles.referenceImage} />
      <Text numberOfLines={1} style={styles.referenceName}>
        {reference.name}
      </Text>
      <Ionicons name="expand-outline" size={13} color={Colors.secondaryText} />
    </Pressable>
  );
}

function PointCard({
  title,
  points,
  tone,
  icon,
  onPressReference,
}: {
  title: string;
  points: ChatCaseStrengthAction['positives'];
  tone: 'positive' | 'negative';
  icon: 'thumbs-up-outline' | 'thumbs-down-outline';
  onPressReference: (reference: ChatCaseStrengthReference) => void;
}) {
  const colors = Colors.caseStrength[tone];

  return (
    <View style={[styles.pointsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.pointsHeader}>
        <View style={[styles.pointsIcon, { backgroundColor: Colors.surface }]}>
          <Ionicons name={icon} size={17} color={colors.accent} />
        </View>
        <Text style={styles.pointsTitle}>{title}</Text>
        <View style={[styles.pointsCount, { backgroundColor: Colors.surface }]}>
          <Text style={[styles.pointsCountText, { color: colors.accent }]}>{points.length}</Text>
        </View>
      </View>
      {points.length ? (
        <View style={styles.pointsList}>
          {points.map((point, index) => (
            <View key={`${point.description}-${index}`} style={styles.point}>
              <View style={[styles.pointBullet, { backgroundColor: colors.accent }]} />
              <View style={styles.pointCopy}>
                <Text style={styles.pointDescription}>{point.description}</Text>
                {point.reference.length ? (
                  <View style={styles.references}>
                    {point.reference.map((reference) => (
                      <ReferenceChip
                        key={reference.attachment_id}
                        onPress={onPressReference}
                        reference={reference}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyPoints}>
          {tone === 'positive'
            ? 'Bu değerlendirmede öne çıkan olumlu nokta yok.'
            : 'Mevcut bilgilerde belirgin bir eksik nokta yok.'}
        </Text>
      )}
    </View>
  );
}

export default function ChatCaseStrength({
  action,
  onPressReference,
}: {
  action: ChatCaseStrengthAction;
  onPressReference: (reference: ChatCaseStrengthReference) => void;
}) {
  const { width: windowWidth } = useWindowDimensions();
  const gaugeWidth = Math.min(Math.max(windowWidth - 72, 220), 280);
  const gaugeCenterX = gaugeWidth / 2;
  const gaugeCenterY = gaugeWidth * 0.47;
  const gaugeRadius = Math.min(gaugeWidth * 0.43, 111);
  const activeSegments = Math.round((action.rate / 100) * GAUGE_SEGMENT_COUNT);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="analytics-outline" size={19} color={Colors.active} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>DOSYA DEĞERLENDİRMESİ</Text>
          <Text style={styles.title}>Dosyanızın Gücü</Text>
        </View>
        <View style={styles.headerBadge}>
          <Ionicons name="sparkles-outline" size={15} color={Colors.active} />
          <Text style={styles.headerBadgeText}>Analiz</Text>
        </View>
      </View>

      <View style={styles.gaugeWrap}>
        <View style={[styles.gauge, { width: gaugeWidth, height: gaugeCenterY + 10 }]}>
          {Array.from({ length: GAUGE_SEGMENT_COUNT }, (_, index) => {
            const angle = Math.PI - (index / (GAUGE_SEGMENT_COUNT - 1)) * Math.PI;
            const left = gaugeCenterX + gaugeRadius * Math.cos(angle) - 2;
            const top = gaugeCenterY - gaugeRadius * Math.sin(angle) - 7;
            const isActive = index < activeSegments;

            return (
              <View
                key={index}
                style={[
                  styles.gaugeSegment,
                  {
                    left,
                    top,
                    backgroundColor: isActive
                      ? interpolateColor(index / (GAUGE_SEGMENT_COUNT - 1))
                      : Colors.softSurface,
                    transform: [{ rotate: `${90 - (angle * 180) / Math.PI}deg` }],
                  },
                ]}
              />
            );
          })}
          <View style={styles.gaugeValue}>
            <Text style={styles.rate}>{Math.round(action.rate)}%</Text>
            <Text style={styles.rateLabel}>DOSYA GÜCÜ</Text>
          </View>
        </View>
      </View>

      <View style={styles.explanationCard}>
        <View style={styles.sectionHeading}>
          <Ionicons name="document-text-outline" size={17} color={Colors.active} />
          <Text style={styles.sectionTitle}>Genel değerlendirme</Text>
        </View>
        <MarkdownCopy>{action.explanation}</MarkdownCopy>
      </View>

      <PointCard
        icon="thumbs-up-outline"
        onPressReference={onPressReference}
        points={action.positives}
        title="Olumlu noktalar"
        tone="positive"
      />
      <PointCard
        icon="thumbs-down-outline"
        onPressReference={onPressReference}
        points={action.negatives}
        title="Dikkat edilmesi gerekenler"
        tone="negative"
      />

      <View style={styles.recommendationCard}>
        <View style={styles.sectionHeading}>
          <Ionicons name="compass-outline" size={18} color={Colors.active} />
          <Text style={styles.sectionTitle}>Önerilen sonraki adımlar</Text>
        </View>
        <MarkdownCopy>{action.recommendations}</MarkdownCopy>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: 11,
    marginBottom: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 22,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.softSurface,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: Colors.secondaryText,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  title: {
    marginTop: 3,
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.softSurface,
  },
  headerBadgeText: {
    color: Colors.active,
    fontSize: 10,
    fontWeight: '700',
  },
  gaugeWrap: {
    alignItems: 'center',
    marginTop: 3,
    marginBottom: -3,
  },
  gauge: {
    position: 'relative',
    overflow: 'hidden',
  },
  gaugeSegment: {
    position: 'absolute',
    width: 4,
    height: 14,
    borderRadius: 3,
  },
  gaugeValue: {
    position: 'absolute',
    top: 69,
    right: 0,
    left: 0,
    alignItems: 'center',
  },
  rate: {
    color: Colors.text,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -1,
  },
  rateLabel: {
    marginTop: 1,
    color: Colors.secondaryText,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  explanationCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.background,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },
  sectionTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  pointsCard: {
    padding: 13,
    borderWidth: 1,
    borderRadius: 16,
  },
  pointsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 11,
  },
  pointsIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  pointsTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  pointsCount: {
    minWidth: 25,
    height: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 9,
  },
  pointsCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pointsList: {
    gap: 12,
  },
  point: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  pointBullet: {
    width: 7,
    height: 7,
    marginTop: 6,
    borderRadius: 4,
  },
  pointCopy: {
    flex: 1,
    gap: 7,
  },
  pointDescription: {
    color: Colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
  references: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  referenceChip: {
    maxWidth: '100%',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 4,
    paddingRight: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    backgroundColor: Colors.surface,
  },
  referenceImage: {
    width: 25,
    height: 25,
    borderRadius: 7,
    backgroundColor: Colors.softSurface,
  },
  referenceName: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: 10,
    fontWeight: '600',
  },
  emptyPoints: {
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
  },
  recommendationCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    backgroundColor: Colors.softSurface,
  },
  pressed: {
    opacity: 0.72,
  },
});
