import { STORAGE_KEYS } from '@/constants/StorageKeys';
import { storage } from '../../../../storage/storage';

export type SensitivePersonalInfo = {
  phone: string;
  nationalId: string;
  address: string;
  birthDate: string;
  updatedAt: string;
};

export const EMPTY_SENSITIVE_INFO: SensitivePersonalInfo = {
  phone: '',
  nationalId: '',
  address: '',
  birthDate: '',
  updatedAt: '',
};

function sanitizeKeySegment(userId: string): string {
  return userId.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function getPinStorageKey(userId: string): string {
  return `${STORAGE_KEYS.SECURE.PERSONAL_INFO_PIN}_${sanitizeKeySegment(userId)}`;
}

function getDataStorageKey(userId: string): string {
  return `${STORAGE_KEYS.SECURE.PERSONAL_INFO_DATA}_${sanitizeKeySegment(userId)}`;
}

function parseSensitivePersonalInfo(raw: string | null): SensitivePersonalInfo | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    return {
      phone: typeof record.phone === 'string' ? record.phone : '',
      nationalId: typeof record.nationalId === 'string' ? record.nationalId : '',
      address: typeof record.address === 'string' ? record.address : '',
      birthDate: typeof record.birthDate === 'string' ? record.birthDate : '',
      updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export async function hasPersonalInfoPin(userId: string): Promise<boolean> {
  if (!userId) {
    return false;
  }
  const storedPin = await storage.getSecure(getPinStorageKey(userId));
  return typeof storedPin === 'string' && /^\d{6}$/.test(storedPin);
}

export async function savePersonalInfoPin(userId: string, pin: string): Promise<boolean> {
  if (!userId || !/^\d{6}$/.test(pin)) {
    return false;
  }
  return storage.setSecure(getPinStorageKey(userId), pin);
}

export async function verifyPersonalInfoPin(userId: string, pin: string): Promise<boolean> {
  if (!userId || !/^\d{6}$/.test(pin)) {
    return false;
  }
  const storedPin = await storage.getSecure(getPinStorageKey(userId));
  return storedPin !== null && storedPin === pin;
}

export async function hasSensitivePersonalInfo(userId: string): Promise<boolean> {
  const data = await getSensitivePersonalInfo(userId);
  if (!data) {
    return false;
  }
  return Boolean(data.phone || data.nationalId || data.address || data.birthDate);
}

export async function getSensitivePersonalInfo(
  userId: string,
): Promise<SensitivePersonalInfo | null> {
  if (!userId) {
    return null;
  }
  const raw = await storage.getSecure(getDataStorageKey(userId));
  return parseSensitivePersonalInfo(raw);
}

export async function saveSensitivePersonalInfo(
  userId: string,
  info: Omit<SensitivePersonalInfo, 'updatedAt'>,
): Promise<boolean> {
  if (!userId) {
    return false;
  }
  const payload: SensitivePersonalInfo = {
    ...info,
    updatedAt: new Date().toISOString(),
  };
  return storage.setSecure(getDataStorageKey(userId), JSON.stringify(payload));
}
