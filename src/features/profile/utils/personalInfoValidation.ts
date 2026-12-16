export type SensitiveInfoFieldErrors = Partial<{
  phone: string;
  nationalId: string;
  address: string;
  birthDate: string;
}>;

export function digitsOnly(value: string, maxLength?: number): string {
  const cleaned = value.replace(/\D/g, '');
  return typeof maxLength === 'number' ? cleaned.slice(0, maxLength) : cleaned;
}

export function formatTurkishPhone(rawDigits: string): string {
  const digits = digitsOnly(rawDigits, 10);
  const parts: string[] = [];
  if (digits.length > 0) parts.push(digits.slice(0, 3));
  if (digits.length > 3) parts.push(digits.slice(3, 6));
  if (digits.length > 6) parts.push(digits.slice(6, 8));
  if (digits.length > 8) parts.push(digits.slice(8, 10));
  return parts.join(' ');
}

export function formatBirthDateInput(value: string): string {
  const digits = digitsOnly(value, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4, 8)}`;
}

export function validateTurkishPhone(rawValue: string): string | null {
  const digits = digitsOnly(rawValue);
  if (!digits) {
    return 'Telefon numarası zorunludur.';
  }
  if (digits.startsWith('0')) {
    return 'Başında 0 olmadan 10 haneli numaranızı girin (örn. 5XX XXX XX XX).';
  }
  if (digits.length !== 10) {
    return 'Telefon numarası +90 hariç 10 haneli olmalıdır.';
  }
  if (!/^[2-5]\d{9}$/.test(digits)) {
    return 'Geçerli bir Türkiye telefon numarası girin.';
  }
  return null;
}

export function validateTurkishNationalId(rawValue: string): string | null {
  const digits = digitsOnly(rawValue);
  if (!digits) {
    return 'T.C. Kimlik Numarası zorunludur.';
  }
  if (digits.length !== 11) {
    return 'T.C. Kimlik Numarası 11 haneli olmalıdır.';
  }
  if (digits.startsWith('0')) {
    return 'T.C. Kimlik Numarası 0 ile başlayamaz.';
  }

  const nums = digits.split('').map(Number);
  const oddSum = nums[0] + nums[2] + nums[4] + nums[6] + nums[8];
  const evenSum = nums[1] + nums[3] + nums[5] + nums[7];
  const tenthDigit = (((oddSum * 7 - evenSum) % 10) + 10) % 10;
  const eleventhDigit = nums.slice(0, 10).reduce((sum, n) => sum + n, 0) % 10;

  if (tenthDigit !== nums[9] || eleventhDigit !== nums[10]) {
    return 'Geçersiz T.C. Kimlik Numarası. Lütfen kontrol edin.';
  }

  return null;
}

export function validateBirthDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Doğum tarihi zorunludur.';
  }

  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
  if (!match) {
    return 'Doğum tarihini GG.AA.YYYY formatında girin.';
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return 'Geçerli bir gün ve ay girin.';
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  if (year < 1900 || year > currentYear) {
    return `Doğum yılı 1900 ile ${currentYear} arasında olmalıdır.`;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return 'Takvimde geçerli bir tarih girin.';
  }

  const todayStart = new Date(currentYear, now.getMonth(), now.getDate());
  if (parsed > todayStart) {
    return 'Doğum tarihi bugünden ileri bir tarih olamaz.';
  }

  return null;
}

export function validateAddress(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Adres bilgisi zorunludur.';
  }
  if (trimmed.length < 10) {
    return 'Lütfen açık adresinizi en az 10 karakter olacak şekilde girin.';
  }
  return null;
}

export function validateSensitivePersonalInfoForm(input: {
  phone: string;
  nationalId: string;
  birthDate: string;
  address: string;
}): { isValid: boolean; errors: SensitiveInfoFieldErrors } {
  const errors: SensitiveInfoFieldErrors = {};

  const phoneError = validateTurkishPhone(input.phone);
  if (phoneError) errors.phone = phoneError;

  const nationalIdError = validateTurkishNationalId(input.nationalId);
  if (nationalIdError) errors.nationalId = nationalIdError;

  const birthDateError = validateBirthDate(input.birthDate);
  if (birthDateError) errors.birthDate = birthDateError;

  const addressError = validateAddress(input.address);
  if (addressError) errors.address = addressError;

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
