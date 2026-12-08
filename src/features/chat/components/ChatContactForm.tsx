import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import type { ChatContactFormAction } from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';

type ContactMethod = {
  key: 'web' | 'phone' | 'whatsapp' | 'email';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  accent: string;
  tint: string;
};

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function getLogoUrl(domain: string) {
  const token = process.env.EXPO_PUBLIC_LOGO_DEV_TOKEN;
  const normalizedDomain = domain.trim().replace(/^https?:\/\//i, '').split('/')[0];
  if (!token || !/^[a-z0-9.-]+$/i.test(normalizedDomain)) {
    return null;
  }
  return `https://img.logo.dev/${normalizedDomain}?token=${encodeURIComponent(token)}`;
}

export default function ChatContactForm({ action }: { action: ChatContactFormAction }) {
  const { showToast } = useFeedback();
  const [subject, setSubject] = useState(action.subject);
  const [body, setBody] = useState(action.body);
  const [logoFailed, setLogoFailed] = useState(false);
  const logoUrl = getLogoUrl(action.domain);
  const email = action.contacts.email?.trim() || action.email.trim();

  const contactMethods: ContactMethod[] = [];
  if (action.contacts.web) {
    contactMethods.push({
      key: 'web',
      label: 'Web',
      icon: 'globe-outline',
      value: action.contacts.web,
      ...Colors.contactMethods.web,
    });
  }
  if (action.contacts.phone) {
    contactMethods.push({
      key: 'phone',
      label: 'Telefon',
      icon: 'call-outline',
      value: action.contacts.phone,
      ...Colors.contactMethods.phone,
    });
  }
  if (action.contacts.whatsapp) {
    contactMethods.push({
      key: 'whatsapp',
      label: 'WhatsApp',
      icon: 'logo-whatsapp',
      value: action.contacts.whatsapp,
      ...Colors.contactMethods.whatsapp,
    });
  }
  if (email) {
    contactMethods.push({
      key: 'email',
      label: 'E-posta',
      icon: 'mail-outline',
      value: email,
      ...Colors.contactMethods.email,
    });
  }

  const openUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      showToast('Bağlantı açılamadı', 'Cihazınızda uygun bir uygulama bulunamadı.', 'warning');
    }
  };

  const openContact = (method: ContactMethod) => {
    if (method.key === 'web') {
      const website = /^https?:\/\//i.test(method.value)
        ? method.value
        : `https://${method.value}`;
      void openUrl(website);
      return;
    }
    if (method.key === 'phone') {
      const phone = method.value.replace(/[^\d+]/g, '');
      if (phone) {
        void openUrl(`tel:${phone}`);
      }
      return;
    }
    if (method.key === 'whatsapp') {
      const whatsappUrl = /^https?:\/\//i.test(method.value)
        ? method.value
        : `https://wa.me/${method.value.replace(/\D/g, '')}`;
      void openUrl(whatsappUrl);
      return;
    }
    if (isValidEmail(method.value)) {
      void openUrl(`mailto:${method.value.trim()}`);
    } else {
      showToast('E-posta adresi geçersiz', 'İletişim adresini kontrol edip tekrar deneyin.', 'warning');
    }
  };

  const sendDraft = () => {
    if (!isValidEmail(email)) {
      showToast('E-posta adresi geçersiz', 'İletişim adresini kontrol edip tekrar deneyin.', 'warning');
      return;
    }
    const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    void openUrl(`mailto:${email}?${query}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.companyCard}>
        <View style={styles.logo}>
          {logoUrl && !logoFailed ? (
            <Image
              accessibilityLabel={`${action.company} logosu`}
              onError={() => setLogoFailed(true)}
              resizeMode="contain"
              source={{ uri: logoUrl }}
              style={styles.logoImage}
            />
          ) : (
            <Text style={styles.logoFallback}>
              {action.company.trim().charAt(0).toUpperCase() || '?'}
            </Text>
          )}
        </View>
        <View style={styles.companyCopy}>
          <Text numberOfLines={1} style={styles.companyName}>{action.company}</Text>
          <Text numberOfLines={1} style={styles.companyDomain}>{action.domain}</Text>
        </View>
        <View style={styles.companyBadge}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.success} />
        </View>
      </View>

      {contactMethods.length ? (
        <View style={styles.methodsBubble}>
          <Text style={styles.sectionTitle}>İletişim seçenekleri</Text>
          <View style={styles.methods}>
            {contactMethods.map((method) => (
              <Pressable
                accessibilityRole="button"
                key={method.key}
                onPress={() => openContact(method)}
                style={({ pressed }) => [
                  styles.method,
                  { backgroundColor: method.tint },
                  pressed && styles.pressed,
                ]}>
                <Ionicons name={method.icon} size={16} color={method.accent} />
                <Text style={[styles.methodLabel, { color: method.accent }]}>{method.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.draftCard}>
        <View style={styles.draftHeading}>
          <View style={styles.draftIcon}>
            <Ionicons name="mail-open-outline" size={17} color={Colors.contactMethods.email.accent} />
          </View>
          <View style={styles.draftHeadingCopy}>
            <Text style={styles.draftTitle}>E-posta taslağı</Text>
            <Text style={styles.draftHint}>Göndermeden önce düzenleyebilirsiniz</Text>
          </View>
        </View>

        <Text style={styles.fieldLabel}>Konu</Text>
        <TextInput
          accessibilityLabel="E-posta konusu"
          onChangeText={setSubject}
          placeholder="E-posta konusu"
          placeholderTextColor={Colors.inactive}
          value={subject}
          style={styles.subjectInput}
        />
        <Text style={styles.fieldLabel}>Mesaj</Text>
        <TextInput
          accessibilityLabel="E-posta mesajı"
          multiline
          onChangeText={setBody}
          placeholder="E-posta mesajı"
          placeholderTextColor={Colors.inactive}
          textAlignVertical="top"
          value={body}
          style={styles.bodyInput}
        />
        <Pressable
          accessibilityRole="button"
          onPress={sendDraft}
          style={({ pressed }) => [styles.sendButton, pressed && styles.sendButtonPressed]}>
          <Ionicons name="paper-plane-outline" size={17} color={Colors.background} />
          <Text style={styles.sendButtonText}>E-posta ile gönder</Text>
        </Pressable>
        <Text style={styles.sendNote}>E-posta uygulamanız açılır; son gönderimi oradan yapabilirsiniz.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    marginLeft: 37,
    marginBottom: 18,
  },
  companyCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  logo: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: Colors.softSurface,
  },
  logoImage: {
    width: 34,
    height: 34,
  },
  logoFallback: {
    color: Colors.active,
    fontSize: 20,
    fontWeight: '700',
  },
  companyCopy: {
    flex: 1,
    marginLeft: 12,
  },
  companyName: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  companyDomain: {
    marginTop: 4,
    color: Colors.secondaryText,
    fontSize: 12,
  },
  companyBadge: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.contactMethods.phone.tint,
  },
  methodsBubble: {
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    backgroundColor: Colors.surface,
  },
  sectionTitle: {
    marginBottom: 11,
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  methods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  method: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  methodLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
  draftCard: {
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    borderRadius: 19,
    backgroundColor: Colors.softSurface,
  },
  draftHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  draftIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.contactMethods.email.tint,
  },
  draftHeadingCopy: {
    marginLeft: 10,
  },
  draftTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  draftHint: {
    marginTop: 3,
    color: Colors.secondaryText,
    fontSize: 11,
  },
  fieldLabel: {
    marginBottom: 6,
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  subjectInput: {
    minHeight: 44,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.background,
    color: Colors.text,
    fontSize: 14,
  },
  bodyInput: {
    minHeight: 150,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.background,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  sendButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: Colors.active,
  },
  sendButtonPressed: {
    opacity: 0.84,
  },
  sendButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  sendNote: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
});
