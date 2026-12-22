// The login token lives in the phone's secure storage (Keychain on iOS, Keystore on Android).
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "cc_token";
const web = Platform.OS === "web";

export const getToken = async () => (web ? globalThis.localStorage?.getItem(KEY) ?? null : SecureStore.getItemAsync(KEY));
export const setToken = async (t: string) => (web ? globalThis.localStorage?.setItem(KEY, t) : SecureStore.setItemAsync(KEY, t));
export const clearToken = async () => (web ? globalThis.localStorage?.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));
