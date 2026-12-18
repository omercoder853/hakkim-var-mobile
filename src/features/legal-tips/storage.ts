import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/constants/StorageKeys';
import type { LegalTip, SavedLegalTip } from './types';

function isLegalTip(value: unknown): value is LegalTip {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const tip = value as Record<string, unknown>;
  return (
    typeof tip.No === 'number' &&
    typeof tip.Kategori === 'string' &&
    typeof tip.Baslik === 'string' &&
    typeof tip.Aciklama === 'string' &&
    typeof tip.Yasal_Dayanak === 'string' &&
    typeof tip.Madde_ve_Ilgili_Hukum === 'string'
  );
}

function isSavedLegalTip(value: unknown): value is SavedLegalTip {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const savedTip = value as Record<string, unknown>;
  return (
    Number.isInteger(savedTip.index) &&
    typeof savedTip.savedAt === 'string' &&
    isLegalTip(savedTip.item)
  );
}

export async function getSavedLegalTips(): Promise<Record<string, SavedLegalTip>> {
  const storedValue = await AsyncStorage.getItem(STORAGE_KEYS.APP.SAVED_LEGAL_TIPS);
  if (storedValue === null) {
    return {};
  }

  const parsedValue: unknown = JSON.parse(storedValue);
  if (typeof parsedValue !== 'object' || parsedValue === null || Array.isArray(parsedValue)) {
    throw new Error('Kaydedilen hukuk bilgileri verisi okunamadı.');
  }

  const savedTips: Record<string, SavedLegalTip> = {};
  for (const [key, value] of Object.entries(parsedValue)) {
    if (!isSavedLegalTip(value) || key !== String(value.index)) {
      throw new Error('Kaydedilen hukuk bilgileri verisi geçersiz.');
    }
    savedTips[key] = value;
  }

  return savedTips;
}

async function writeSavedLegalTips(savedTips: Record<string, SavedLegalTip>) {
  await AsyncStorage.setItem(
    STORAGE_KEYS.APP.SAVED_LEGAL_TIPS,
    JSON.stringify(savedTips),
  );
}

export async function saveLegalTip(index: number, item: LegalTip): Promise<void> {
  const savedTips = await getSavedLegalTips();
  savedTips[String(index)] = {
    index,
    item,
    savedAt: new Date().toISOString(),
  };
  await writeSavedLegalTips(savedTips);
}

export async function removeSavedLegalTip(index: number): Promise<void> {
  const savedTips = await getSavedLegalTips();
  delete savedTips[String(index)];
  await writeSavedLegalTips(savedTips);
}
