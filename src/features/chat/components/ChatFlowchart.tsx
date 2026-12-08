import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import type { ChatFlowchartAction } from '@/contextapis/ChatContext';

export default function ChatFlowchart({ action }: { action: ChatFlowchartAction }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="git-branch-outline" size={18} color={Colors.flowchart.accent} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>ADIM ADIM YOL HARİTASI</Text>
          <Text style={styles.title}>{action.title}</Text>
        </View>
        <View style={styles.stepCount}>
          <Text style={styles.stepCountText}>{action.steps.length}</Text>
        </View>
      </View>

      <View style={styles.steps}>
        {action.steps.map((step, index) => {
          const isLast = index === action.steps.length - 1;
          return (
            <View key={`${index}-${step.title}`} style={styles.stepRow}>
              <View style={styles.rail}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                {!isLast ? <View style={styles.connector} /> : null}
              </View>
              <View style={[styles.stepCard, isLast && styles.lastStepCard]}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                {step.description ? (
                  <Text style={styles.stepDescription}>{step.description}</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Ionicons name="information-circle-outline" size={15} color={Colors.flowchart.accent} />
        <Text style={styles.footerText}>Adımlar, durumunuza göre değişiklik gösterebilir.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginLeft: 37,
    marginBottom: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.flowchart.line,
    borderRadius: 19,
    backgroundColor: Colors.flowchart.tint,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
  },
  headerIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.background,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: Colors.flowchart.accent,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  title: {
    marginTop: 4,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
  stepCount: {
    minWidth: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
    borderRadius: 10,
    backgroundColor: Colors.flowchart.badge,
  },
  stepCountText: {
    color: Colors.flowchart.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  steps: {
    gap: 0,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  rail: {
    width: 30,
    alignItems: 'center',
  },
  stepNumber: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.flowchart.line,
    borderRadius: 10,
    backgroundColor: Colors.background,
  },
  stepNumberText: {
    color: Colors.flowchart.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  connector: {
    flex: 1,
    width: 2,
    minHeight: 14,
    backgroundColor: Colors.flowchart.line,
  },
  stepCard: {
    flex: 1,
    marginBottom: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
  },
  lastStepCard: {
    marginBottom: 0,
  },
  stepTitle: {
    color: Colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  stepDescription: {
    marginTop: 5,
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 13,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.flowchart.line,
  },
  footerText: {
    flex: 1,
    color: Colors.secondaryText,
    fontSize: 10,
    lineHeight: 15,
  },
});
