import { Platform, TurboModuleRegistry } from "react-native";
import type { User } from "@react-native-google-signin/google-signin";

/** a hidden per-app folder in the user's Drive: we can't see any of their other files */
const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
type Lib = typeof import("@react-native-google-signin/google-signin");
export type Person = { id: string; name: string; email: string };

let lib: Lib | undefined;
function google() {
  if (!lib) {
    // loaded late and only if the native code is there, so the rest of the app still opens in Expo Go
    if (Platform.OS === "web" || !TurboModuleRegistry.get("RNGoogleSignin"))
      throw new Error("Google sign-in needs a development build. It doesn’t work in Expo Go or on the web.");
    lib = require("@react-native-google-signin/google-signin") as Lib;
    lib.GoogleSignin.configure({ scopes: [SCOPE], iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID });
  }
  return lib.GoogleSignin;
}

const person = ({ user }: User): Person => ({ id: user.id, name: user.name ?? user.email, email: user.email });

export async function restore() {
  const res = await google().signInSilently();
  return res.type === "success" ? person(res.data) : null;
}

/** null if they backed out */
export async function signIn() {
  const g = google();
  await g.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await g.signIn();
  if (res.type !== "success") return null;
  // Google lets people untick Drive access on the consent screen
  if (!res.data.scopes.includes(SCOPE) && (await g.addScopes({ scopes: [SCOPE] }))?.type !== "success") {
    await g.signOut();
    throw new Error("Washi Week needs Drive access to sync. Sign in again and allow it.");
  }
  return person(res.data);
}

export const signOut = () => google().signOut();
export const accessToken = async () => (await google().getTokens()).accessToken;
export const dropToken = (t: string) => google().clearCachedAccessToken(t);
