// The login token lives in the phone's secure storage (Keychain on iOS, Keystore on Android).
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "cc_token";
const web = Platform.OS === "web";

export const getToken = async () => (web ? globalThis.localStorage?.getItem(KEY) ?? null : SecureStore.getItemAsync(KEY));
export const setToken = async (t: string) => (web ? globalThis.localStorage?.setItem(KEY, t) : SecureStore.setItemAsync(KEY, t));
export const clearToken = async () => (web ? globalThis.localStorage?.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));

// Remembers that the intro story was shown, so it plays only on the first open.
const STORY = "cc_story_seen";
export const storySeen = async () => (web ? globalThis.localStorage?.getItem(STORY) : await SecureStore.getItemAsync(STORY)) === "1";
export const markStorySeen = async () => (web ? globalThis.localStorage?.setItem(STORY, "1") : SecureStore.setItemAsync(STORY, "1"));
