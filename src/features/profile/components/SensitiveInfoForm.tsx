import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import type { SensitivePersonalInfo } from '@/features/profile/services/sensitiveProfileStorage';
import {
  digitsOnly,
  formatBirthDateInput,
  formatTurkishPhone,
  validateSensitivePersonalInfoForm,
  type SensitiveInfoFieldErrors,
} from '@/features/profile/utils/personalInfoValidation';

type SensitiveInfoFormProps = {
  initialData: SensitivePersonalInfo;
  onSave: (data: Omit<SensitivePersonalInfo, 'updatedAt'>) => Promise<void>;
  onLock: () => void;
};

function hasAnyData(data: SensitivePersonalInfo): boolean {
  return Boolean(data.phone || data.nationalId || data.address || data.birthDate);
}

function formatUpdatedAt(isoString: string): string | null {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function SensitiveInfoForm({
  initialData,
  onSave,
  onLock,
}: SensitiveInfoFormProps) {
  const alreadySaved = hasAnyData(initialData);
  const [isEditing, setIsEditing] = useState(!alreadySaved);
  const [phone, setPhone] = useState(initialData.phone);
  const [nationalId, setNationalId] = useState(initialData.nationalId);
  const [birthDate, setBirthDate] = useState(initialData.birthDate);
  const [address, setAddress] = useState(initialData.address);
  const [errors, setErrors] = useState<SensitiveInfoFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const cleanPhone = digitsOnly(phone, 10);
    const cleanNationalId = digitsOnly(nationalId, 11);
    const cleanBirthDate = birthDate.trim();
    const cleanAddress = address.trim();

    const validation = validateSensitivePersonalInfoForm({
      phone: cleanPhone,
      nationalId: cleanNationalId,
      birthDate: cleanBirthDate,
      address: cleanAddress,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      await onSave({
        phone: cleanPhone,
        nationalId: cleanNationalId,
        birthDate: cleanBirthDate,
        address: cleanAddress,
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setPhone(initialData.phone);
    setNationalId(initialData.nationalId);
    setBirthDate(initialData.birthDate);
    setAddress(initialData.address);
    setErrors({});
    setIsEditing(false);
  };

  const formattedUpdated = formatUpdatedAt(initialData.updatedAt);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.unlockedPill}>
          <Ionicons name="lock-open-outline" size={14} color={Colors.profile.unlockedBadgeText} />
          <Text style={styles.unlockedPillText}>Kilit Açık</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onLock}
          style={({ pressed }) => [styles.lockNowButton, pressed && styles.pressed]}>
          <Ionicons name="lock-closed-outline" size={14} color={Colors.active} />
          <Text style={styles.lockNowText}>Kilitle</Text>
        </Pressable>
      </View>

      {!isEditing && alreadySaved ? (
        <View style={styles.summaryWrapper}>
          <SummaryRow
            icon="call-outline"
            label="Telefon Numarası"
            value={`+90 ${formatTurkishPhone(initialData.phone)}`}
          />
          <View style={styles.divider} />
          <SummaryRow
            icon="card-outline"
            label="T.C. Kimlik Numarası"
            value={initialData.nationalId}
          />
          <View style={styles.divider} />
          <SummaryRow
            icon="calendar-outline"
            label="Doğum Tarihi"
            value={initialData.birthDate}
          />
          <View style={styles.divider} />
          <SummaryRow
            icon="location-outline"
            label="Adres"
            value={initialData.address}
          />

          {formattedUpdated ? (
            <Text style={styles.updatedNote}>Son güncelleme: {formattedUpdated}</Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => setIsEditing(true)}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Ionicons name="create-outline" size={17} color={Colors.active} />
            <Text style={styles.editButtonText}>Bilgileri Düzenle</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.formWrapper}>
          <View style={styles.field}>
            <Text style={styles.label}>Telefon Numarası</Text>
            <View style={[styles.inputShell, errors.phone ? styles.inputShellError : null]}>
              <View style={styles.phonePrefix}>
                <Text style={styles.phonePrefixText}>+90</Text>
              </View>
              <TextInput
                accessibilityLabel="Telefon Numarası"
                editable={!isSaving}
                keyboardType="number-pad"
                maxLength={13}
                onChangeText={(text) => {
                  setPhone(digitsOnly(text, 10));
                  if (errors.phone) {
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }
                }}
                placeholder="5XX XXX XX XX"
                placeholderTextColor={Colors.inactive}
                selectionColor={Colors.active}
                style={styles.input}
                value={formatTurkishPhone(phone)}
              />
            </View>
            {errors.phone ? <Text style={styles.fieldError}>{errors.phone}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>T.C. Kimlik Numarası</Text>
            <View style={[styles.inputShell, errors.nationalId ? styles.inputShellError : null]}>
              <Ionicons name="card-outline" size={18} color={Colors.inactive} />
              <TextInput
                accessibilityLabel="T.C. Kimlik Numarası"
                editable={!isSaving}
                keyboardType="number-pad"
                maxLength={11}
                onChangeText={(text) => {
                  setNationalId(digitsOnly(text, 11));
                  if (errors.nationalId) {
                    setErrors((prev) => ({ ...prev, nationalId: undefined }));
                  }
                }}
                placeholder="11 haneli T.C. Kimlik No"
                placeholderTextColor={Colors.inactive}
                selectionColor={Colors.active}
                style={styles.input}
                value={nationalId}
              />
            </View>
            {errors.nationalId ? <Text style={styles.fieldError}>{errors.nationalId}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Doğum Tarihi</Text>
            <View style={[styles.inputShell, errors.birthDate ? styles.inputShellError : null]}>
              <Ionicons name="calendar-outline" size={18} color={Colors.inactive} />
              <TextInput
                accessibilityLabel="Doğum Tarihi"
                editable={!isSaving}
                keyboardType="number-pad"
                maxLength={10}
                onChangeText={(text) => {
                  setBirthDate(formatBirthDateInput(text));
                  if (errors.birthDate) {
                    setErrors((prev) => ({ ...prev, birthDate: undefined }));
                  }
                }}
                placeholder="GG.AA.YYYY"
                placeholderTextColor={Colors.inactive}
                selectionColor={Colors.active}
                style={styles.input}
                value={birthDate}
              />
            </View>
            {errors.birthDate ? <Text style={styles.fieldError}>{errors.birthDate}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Açık Adres</Text>
            <View
              style={[
                styles.inputShell,
                styles.multilineShell,
                errors.address ? styles.inputShellError : null,
              ]}>
              <Ionicons
                name="location-outline"
                size={18}
                color={Colors.inactive}
                style={styles.multilineIcon}
              />
              <TextInput
                accessibilityLabel="Açık Adres"
                editable={!isSaving}
                multiline
                numberOfLines={3}
                onChangeText={(text) => {
                  setAddress(text);
                  if (errors.address) {
                    setErrors((prev) => ({ ...prev, address: undefined }));
                  }
                }}
                placeholder="Mahalle, sokak, bina/daire no, ilçe / il"
                placeholderTextColor={Colors.inactive}
                selectionColor={Colors.active}
                style={[styles.input, styles.multilineInput]}
                textAlignVertical="top"
                value={address}
              />
            </View>
            {errors.address ? <Text style={styles.fieldError}>{errors.address}</Text> : null}
          </View>

          <View style={styles.actionRow}>
            {alreadySaved ? (
              <Pressable
                accessibilityRole="button"
                disabled={isSaving}
                onPress={handleCancelEdit}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                <Text style={styles.cancelButtonText}>Vazgeç</Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={() => {
                void handleSave();
              }}
              style={({ pressed }) => [
                styles.saveButton,
                (pressed || isSaving) && styles.saveButtonDisabled,
              ]}>
              {isSaving ? (
                <ActivityIndicator size="small" color={Colors.background} />
              ) : (
                <>
                  <Ionicons name="shield-checkmark-outline" size={17} color={Colors.background} />
                  <Text style={styles.saveButtonText}>Bilgileri Kaydet</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <View style={styles.summaryIcon}>
        <Ionicons name={icon} size={17} color={Colors.active} />
      </View>
      <View style={styles.summaryCopy}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <Text style={styles.summaryValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  unlockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.profile.unlockedBadgeBg,
  },
  unlockedPillText: {
    color: Colors.profile.unlockedBadgeText,
    fontSize: 11,
    fontWeight: '700',
  },
  lockNowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.softSurface,
  },
  lockNowText: {
    color: Colors.active,
    fontSize: 12,
    fontWeight: '600',
  },
  summaryWrapper: {
    gap: 2,
  },
  summaryRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 6,
  },
  summaryIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: Colors.softSurface,
  },
  summaryCopy: {
    flex: 1,
  },
  summaryLabel: {
    color: Colors.secondaryText,
    fontSize: 11,
  },
  summaryValue: {
    marginTop: 3,
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 45,
    backgroundColor: Colors.border,
  },
  updatedNote: {
    marginTop: 8,
    color: Colors.secondaryText,
    fontSize: 11,
  },
  editButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    backgroundColor: Colors.softSurface,
  },
  editButtonText: {
    color: Colors.active,
    fontSize: 14,
    fontWeight: '700',
  },
  formWrapper: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  inputShell: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
    backgroundColor: Colors.background,
  },
  inputShellError: {
    borderColor: Colors.danger,
  },
  phonePrefix: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.profile.prefixSurface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  phonePrefixText: {
    color: Colors.active,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 14,
  },
  multilineShell: {
    alignItems: 'flex-start',
    paddingTop: 12,
    paddingBottom: 8,
  },
  multilineIcon: {
    marginTop: 2,
  },
  multilineInput: {
    minHeight: 72,
    paddingTop: 0,
  },
  fieldError: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.softBorder,
    backgroundColor: Colors.softSurface,
  },
  cancelButtonText: {
    color: Colors.active,
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1.5,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 13,
    backgroundColor: Colors.active,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
