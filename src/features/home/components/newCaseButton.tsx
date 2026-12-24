
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';

import { Colors } from '@/constants/colors';

const mascotImage = require('../../../../assets/hakkım_var_maskot_sol.png');

interface NewCaseButtonProps {
  onPress: (event: GestureResponderEvent) => void;
}

const NewCaseButton: React.FC<NewCaseButtonProps> = ({ onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Yeni vaka oluştur"
    onPress={onPress}
    style={({ pressed }) => [styles.container, pressed && styles.pressed]}>
    <View pointerEvents="none" style={styles.cornerAccent} />

    <Image
        pointerEvents="none"
        resizeMode="contain"
        source={mascotImage}
        style={styles.mascotImage}
      />

    <View style={styles.content}>
      <Text style={styles.title}>Yeni Vaka Oluştur</Text>
      <Text style={styles.description}>
        Yeni bir vaka oluşturup sürecini başlat.
      </Text>
    </View>

    <View style={styles.arrowContainer}>
      <Ionicons name="chevron-forward" size={18} color="#FFFBF5" />
    </View>
  </Pressable>
);

export default NewCaseButton;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    overflow: 'hidden',
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderWidth: 1,
    borderColor: '#EADCCF',
    backgroundColor: '#FBF3EA',
    backgroundImage: 'linear-gradient(135deg, #FFFBF6 0%, #F5EADE 100%)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cornerAccent: {
    position: 'absolute',
    right: -22,
    bottom: -36,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(214, 186, 160, 0.24)',
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  iconContainer: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#F1E4D6',
  },
  mascotImage: {
    width: 92,
    height: 92,
    position:"absolute",
    left:-17
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: 3,
    marginLeft:52
  },
  title: {
    color: Colors.active,
    fontSize: 16.5,
    lineHeight: 21,
    fontWeight: '700',
  },
  description: {
    color: Colors.secondaryText,
    fontSize: 13,
    lineHeight: 18,
  },
  arrowContainer: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#734E3A',
  },
});
