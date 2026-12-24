import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { router } from 'expo-router';
import { TabList, TabSlot, Tabs, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';

const mascotTabIcon = require('../../assets/hakkım_var_maskot_alt.png');

type TabName = 'home' | 'applications' | 'barcode' | 'profile';
type TabItem = {
  name: TabName;
  href:
    | '/(tabs)'
    | '/(tabs)/applications'
    | '/(tabs)/barcode'
    | '/(tabs)/profile';
  label: string;
  icon: SymbolViewProps['name'];
};

const tabItems: TabItem[] = [
  {
    name: 'home',
    href: '/(tabs)',
    label: 'Ana Sayfa',
    icon: { ios: 'house.fill', android: 'home', web: 'home' },
  },
  {
    name: 'applications',
    href: '/(tabs)/applications',
    label: 'Vakalarım',
    icon: { ios: 'folder', android: 'folder_open', web: 'folder_open' },
  },
  {
    name: 'barcode',
    href: '/(tabs)/barcode',
    label: 'Barkod',
    icon: {
      ios: 'barcode',
      android: 'barcode',
      web: 'barcode',
    },
  },
  {
    name: 'profile',
    href: '/(tabs)/profile',
    label: 'Profil',
    icon: { ios: 'person.crop.circle.fill', android: 'person', web: 'person' },
  },
];

export default function AppTabs() {
  const insets = useSafeAreaInsets();
  const renderTab = (item: TabItem) => (
    <TabTrigger key={item.name} name={item.name} href={item.href} asChild>
      <TabButton label={item.label} icon={item.icon} />
    </TabTrigger>
  );

  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.tabSlot} />
      <TabList asChild>
        <View
          style={StyleSheet.flatten([
            styles.tabList,
            { paddingBottom: Math.max(insets.bottom, 8) },
          ])}>
          {tabItems.slice(0, 2).map(renderTab)}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Yeni vaka oluştur"
            onPress={() => router.push('/chat')}
            style={({ pressed }) => [styles.newCaseTab, pressed && styles.pressed]}>
            <View style={styles.newCaseIcon}>
              <Image source={mascotTabIcon} resizeMode="contain" style={styles.newCaseImage} />
            </View>
            <Text style={styles.newCaseLabel}>Yeni vaka</Text>
          </Pressable>
          {tabItems.slice(2).map(renderTab)}
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({
  ref: triggerRef,
  label,
  icon,
  isFocused,
  ...props
}: TabTriggerSlotProps & {
  label: string;
  icon: SymbolViewProps['name'];
}) {
  void triggerRef;
  const color = isFocused ? Colors.active : Colors.inactive;

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}>
      <SymbolView name={icon} size={22} tintColor={color} />
      <Text style={[styles.tabLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  tabSlot: {
    flex: 1,
  },
  tabList: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.background,
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 9,
  },
  tabButton: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
  },
  newCaseTab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  newCaseIcon: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  newCaseImage: {
    position: 'absolute',
    top: -35.5,
    left: -21.5,
    width: 65,
    height: 65,
  },
  newCaseLabel: {
    color: Colors.active,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.65,
  },
});
