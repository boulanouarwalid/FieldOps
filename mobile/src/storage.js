import Storage from 'expo-sqlite/kv-store';
import * as SecureStore from 'expo-secure-store';

export const getData = async (key) => {
  const value = await Storage.getItem(key);
  return value ? JSON.parse(value) : null;
};
export const setData = (key, data) => Storage.setItem(key, JSON.stringify(data));
export const getSession = async () => {
  const value = await SecureStore.getItemAsync('fieldops.session');
  return value ? JSON.parse(value) : null;
};
export const setSession = (value) => value
  ? SecureStore.setItemAsync('fieldops.session', JSON.stringify(value))
  : SecureStore.deleteItemAsync('fieldops.session');
