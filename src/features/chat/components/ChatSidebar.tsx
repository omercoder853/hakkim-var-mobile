import { Ionicons } from '@expo/vector-icons';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { getChatSummary, type Chat } from '@/contextapis/ChatContext';

type ChatSidebarProps = {
  chats: Chat[];
  activeChatId: string | null;
  disabled?: boolean;
  onSelectChat: (chat: Chat) => void;
  onNewChat: () => void;
  onDeleteChat: (chat: Chat) => void;
  onClose?: () => void;
};

function formatChatDate(date: string) {
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return '';
  }
  return parsedDate.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

export default function ChatSidebar({
  chats,
  activeChatId,
  disabled = false,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onClose,
}: ChatSidebarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.brandMark}>
          <Ionicons name="shield-checkmark" size={20} color={Colors.background} />
        </View>
        <View style={styles.brandCopy}>
          <Text style={styles.brandTitle}>Hakkım Var</Text>
          <Text style={styles.brandSubtitle}>Tüketici asistanı</Text>
        </View>
        {onClose ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kenar çubuğunu kapat"
            onPress={onClose}
            style={styles.closeButton}>
            <Ionicons name="close" size={20} color={Colors.secondaryText} />
          </Pressable>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onNewChat}
        style={({ pressed }) => [
          styles.newChatButton,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
        ]}>
        <Ionicons name="add" size={21} color={Colors.background} />
        <Text style={styles.newChatText}>Yeni sohbet</Text>
      </Pressable>

      <View style={styles.historyHeading}>
        <Text style={styles.sectionTitle}>Geçmiş sohbetler</Text>
        <Text style={styles.chatCount}>{chats.length}</Text>
      </View>

      <FlatList
        data={chats}
        keyExtractor={(chat) => chat.id}
        extraData={activeChatId}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyHistory}>
            <Ionicons name="chatbubbles-outline" size={22} color={Colors.inactive} />
            <Text style={styles.emptyHistoryText}>Sohbetleriniz burada görünecek.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isActive = item.id === activeChatId;
          return (
            <View style={[styles.chatRow, isActive && styles.activeChatRow]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sohbeti aç: ${item.title}`}
                disabled={disabled}
                onPress={() => onSelectChat(item)}
                style={({ pressed }) => [
                  styles.chatSelect,
                  disabled && styles.disabled,
                  pressed && !disabled && styles.pressed,
                ]}>
                <Text numberOfLines={1} style={[styles.chatTitle, isActive && styles.activeChatTitle]}>
                  {item.title || 'Yeni sohbet'}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.chatSummary, isActive && styles.activeChatSummary]}>
                  {getChatSummary(item.user_summary).summary || 'Sohbet geçmişi'}
                </Text>
              </Pressable>
              <Text style={styles.chatDate}>{formatChatDate(item.updated_at)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sohbet seçenekleri: ${item.title}`}
                disabled={disabled}
                hitSlop={8}
                onPress={() => onDeleteChat(item)}
                style={({ pressed }) => [
                  styles.moreButton,
                  disabled && styles.disabled,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="ellipsis-horizontal" size={18} color={Colors.secondaryText} />
              </Pressable>
            </View>
          );
        }}
      />

      <View style={styles.sidebarFooter}>
        <Ionicons name="lock-closed-outline" size={14} color={Colors.secondaryText} />
        <Text style={styles.footerText}>Sohbetleriniz size özeldir</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: Colors.softSurface,
  },
  brandRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  brandMark: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
    borderRadius: 14,
    backgroundColor: Colors.active,
  },
  brandCopy: {
    flex: 1,
  },
  brandTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  brandSubtitle: {
    marginTop: 2,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  closeButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: Colors.background,
  },
  newChatButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 15,
    backgroundColor: Colors.active,
  },
  newChatText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  historyHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    color: Colors.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  chatCount: {
    minWidth: 23,
    paddingHorizontal: 7,
    paddingVertical: 3,
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: Colors.border,
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  listContent: {
    flexGrow: 1,
    gap: 6,
    paddingBottom: 12,
  },
  chatRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
    paddingRight: 5,
    borderRadius: 14,
  },
  activeChatRow: {
    backgroundColor: Colors.surface,
  },
  chatSelect: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 60,
    paddingVertical: 10,
  },
  chatTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  activeChatTitle: {
    color: Colors.active,
    fontWeight: '700',
  },
  chatSummary: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 11,
  },
  activeChatSummary: {
    color: Colors.secondaryText,
  },
  chatDate: {
    marginLeft: 6,
    color: Colors.secondaryText,
    fontSize: 10,
  },
  moreButton: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
    borderRadius: 10,
  },
  emptyHistory: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 30,
    gap: 8,
  },
  emptyHistoryText: {
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  sidebarFooter: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.softBorder,
  },
  footerText: {
    color: Colors.secondaryText,
    fontSize: 11,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
