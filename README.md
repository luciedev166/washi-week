# Washi Week ♡
Schedule, Subjects, Tasks. Schedule is built first.

A cozy little scrapbook for school, where your classes, subjects and tasks all stick together in one week.

## Google Drive sync

The Account tab copies your data and files to a hidden app folder in your own Drive. It needs a development build, not Expo Go.

One-time setup in [Google Cloud Console](https://console.cloud.google.com):

1. Make a project and enable the **Google Drive API**.
2. Under **Google Auth Platform**, set up the consent screen (External), add yourself as a test user, and add the scope `.../auth/drive.appdata`.
3. Build the app once: `npx expo run:android`
4. Get the debug SHA-1: `cd android && ./gradlew signingReport`
5. Under **Clients**, create an **Android** client with package `com.luciedev.washiweek` and that SHA-1.

iPhone (needs a Mac): create an **iOS** client with bundle ID `com.luciedev.washiweek`, put `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...` in `.env`, then `npx expo run:ios`.

How syncing works: tap **Sync now** on each device. Changes and deletions go both ways. If the same item was edited on two devices, the one syncing last keeps its version.
