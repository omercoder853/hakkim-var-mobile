import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '@/constants/StorageKeys';

const PREFIX = "@wordistan:";
const SECURE_PREFIX = "wordistan_";

const getData = async <T>(key: string): Promise<T | null> => {
    try {
        const data = await AsyncStorage.getItem(PREFIX + key);
        return data === null ? null : (JSON.parse(data) as T);
    } catch (error) {
        console.error('Storage: Error while getting data from storage:', error);
        return null;
    }
}

const setData = async (key: string, value: unknown): Promise<boolean> => {
    try {
        const safeValue = JSON.stringify(value);
        if (safeValue === undefined) {
            throw new Error('Value cannot be serialized to JSON.');
        }
        await AsyncStorage.setItem(PREFIX + key, safeValue);
        return true;
    } catch (error) {
        console.error('Storage: Error while setting data to storage:', error);
        return false;
    }
}

const removeData = async (key: string): Promise<boolean> => {
    try {
        await AsyncStorage.removeItem(PREFIX + key);
        return true;
    } catch (error) {
        console.error('Storage: Error while deleting data from storage:', error);
        return false;
    }
}

const getSecureData = async (key: string): Promise<string | null> => {
    try {
        const data = await SecureStore.getItemAsync(SECURE_PREFIX + key);
        return data;
    } catch (error) {
        console.error('Secure storage: Error while getting data:', error);
        return null;
    }
}

const setSecureData = async (key: string, value: string): Promise<boolean> => {
    try {
        await SecureStore.setItemAsync(SECURE_PREFIX + key, value);
        return true;
    } catch (error) {
        console.error('Secure storage: Error while setting data:', error);
        return false;
    }
}

const removeSecureData = async (key: string): Promise<boolean> => {
    try {
        await SecureStore.deleteItemAsync(SECURE_PREFIX + key);
        return true
    } catch (error) {
        console.error('Secure storage: Error while deleting data:', error);
        return false;
    }
}

const clearSession = async (): Promise<boolean> => {
    const keyList = Object.values(STORAGE_KEYS.SESSION);
    const updatedKeys = keyList.map((key) => PREFIX + key);
    try {
        await AsyncStorage.multiRemove(updatedKeys);
        await Promise.all([
            SecureStore.deleteItemAsync(SECURE_PREFIX + STORAGE_KEYS.SECURE.ACCESS_TOKEN),
            SecureStore.deleteItemAsync(SECURE_PREFIX + STORAGE_KEYS.SECURE.REFRESH_TOKEN),
        ]);
        return true;
    } catch (error) {
        console.error('Storage: Error while clearing session:', error);
        return false;
    }
}


export const storage = {
    get: getData,
    set: setData,
    remove: removeData,
    getSecure: getSecureData,
    setSecure: setSecureData,
    clearSession,
    removeSecure: removeSecureData,
};