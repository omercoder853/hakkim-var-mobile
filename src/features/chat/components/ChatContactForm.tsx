import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import {
  Keyboard,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/contextapis/AuthContext';
import type { ChatContactFormAction } from '@/contextapis/ChatContext';
import { useFeedback } from '@/contextapis/FeedbackContext';
import { UnlockPinModal } from '@/features/profile/components/UnlockPinModal';
import {
  getSensitivePersonalInfo,
  hasPersonalInfoPin,
} from '@/features/profile/services/sensitiveProfileStorage';
import { formatTurkishPhone } from '@/features/profile/utils/personalInfoValidation';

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

function fillPersonalInfo(
  template: string,
  values: { name: string; surname: string; phone: string; email: string; address: string },
) {
  const replacements: Record<string, string> = {
    name: values.name,
    surname: values.surname,
    phone_number: values.phone,
    email: values.email,
    address: values.address,
  };
  return template.replace(
    /\[(name|surname|phone_number|email|address)\]/gi,
    (placeholder, key: string) => replacements[key.toLowerCase()] || placeholder,
  );
}

export default function ChatContactForm({ action }: { action: ChatContactFormAction }) {
  const { user } = useAuth();
  const { hideAlert, showAlert, showToast } = useFeedback();
  const [subject, setSubject] = useState(action.subject);
  const [body, setBody] = useState(action.body);
  const [logoFailed, setLogoFailed] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [isCheckingPin, setIsCheckingPin] = useState(false);
  const logoUrl = getLogoUrl(action.domain);
  const email = action.contacts.email?.trim() || action.email.trim();
  const userId = user?.id ?? '';

  const requestPersonalInfoFill = async () => {
    if (isCheckingPin) {
      return;
    }
    if (!userId) {
      showToast('Oturum bilgisi bulunamadı', 'Lütfen tekrar giriş yapın.', 'danger');
      return;
    }

    Keyboard.dismiss();
    setIsCheckingPin(true);
    try {
      if (!(await hasPersonalInfoPin(userId))) {
        showAlert(
          'Gizli Bilgi Şifresi Gerekli',
          'Kişisel bilgileri taslağa eklemek için önce 6 haneli gizli bilgi şifresi oluşturun.',
          [
            { text: 'Vazgeç', action: hideAlert, style: 'cancel' },
            {
              text: 'Şifre oluştur',
              action: () => {
                hideAlert();
                router.push({
                  pathname: '/(tabs)/profile/account',
                  params: { openPinModal: '1' },
                });
              },
            },
          ],
        );
        return;
      }
      setPinModalVisible(true);
    } catch (error) {
      console.error('[ChatContactForm] Failed to check personal info PIN.', error);
      showToast('Şifre kontrol edilemedi', 'Lütfen tekrar deneyin.', 'danger');
    } finally {
      setIsCheckingPin(false);
    }
  };

  const fillDraftWithPersonalInfo = async () => {
    setPinModalVisible(false);
    try {
      const info = await getSensitivePersonalInfo(userId);
      const nameParts = user?.full_name?.trim().split(/\s+/).filter(Boolean) ?? [];
      const filledBody = fillPersonalInfo(body, {
        name: nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : nameParts[0] ?? '',
        surname: nameParts.length > 1 ? nameParts[nameParts.length - 1] : '',
        phone: info?.phone ? formatTurkishPhone(info.phone) : '',
        email: user?.email ?? '',
        address: info?.address ?? '',
      });
      if (filledBody === body) {
        showToast('Kayıtlı bilgi bulunamadı', 'Kişisel bilgileriniz taslakta kullanılabilir durumda değil.', 'warning');
        return;
      }
      setBody(filledBody);
      showToast('Kişisel bilgiler eklendi', 'Taslağı göndermeden önce kontrol edip düzenleyebilirsiniz.', 'success');
    } catch (error) {
      console.error('[ChatContactForm] Failed to load personal info for email draft.', error);
      showToast('Bilgiler eklenemedi', 'Kayıtlı kişisel bilgiler alınamadı. Lütfen tekrar deneyin.', 'danger');
    }
  };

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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kayıtlı kişisel bilgileri şifreyle taslağa ekle"
          onPress={() => void requestPersonalInfoFill()}
          style={({ pressed }) => [
            styles.autofillButton,
            isCheckingPin && styles.autofillButtonDisabled,
            pressed && styles.pressed,
          ]}>
          <Ionicons name="lock-closed-outline" size={15} color={Colors.active} />
          <Text style={styles.autofillButtonText}>Kişisel bilgileri şifreyle ekle</Text>
        </Pressable>
        <Text style={styles.autofillHint}>
          Satın alma tarihi gibi taslağa özel alanları ayrıca tamamlayın.
        </Text>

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
      <UnlockPinModal
        onClose={() => setPinModalVisible(false)}
        onForgotPin={() => {
          setPinModalVisible(false);
          router.push({
            pathname: '/(tabs)/profile/account',
            params: { openPinModal: '1' },
          });
        }}
        onUnlocked={() => {
          void fillDraftWithPersonalInfo();
        }}
        userId={userId}
        visible={pinModalVisible}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginBottom: 16,
  },
  companyCard: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  logo: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 12,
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
    marginLeft: 10,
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
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: Colors.contactMethods.phone.tint,
  },
  methodsBubble: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  sectionTitle: {
    marginBottom: 8,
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
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  methodLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
  draftCard: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  draftHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 11,
  },
  draftIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: Colors.contactMethods.email.tint,
  },
  draftHeadingCopy: {
    flex: 1,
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
  autofillButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginBottom: 5,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.softSurface,
  },
  autofillButtonDisabled: {
    opacity: 0.6,
  },
  autofillButtonText: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '600',
  },
  autofillHint: {
    marginBottom: 11,
    color: Colors.secondaryText,
    fontSize: 10,
    lineHeight: 15,
  },
  fieldLabel: {
    marginBottom: 6,
    color: Colors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  subjectInput: {
    minHeight: 40,
    marginBottom: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.background,
    color: Colors.text,
    fontSize: 14,
  },
  bodyInput: {
    minHeight: 96,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.background,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  sendButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 10,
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
