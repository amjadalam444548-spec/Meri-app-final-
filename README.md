# Apna Hisab (Bachat App) — Complete Android Studio Project & AAB Guide

This archive contains the complete **Apna Hisab** project:
- `android/` — Full pre-synced Android Studio & Gradle project (`com.apnahisab.app`), including `AndroidManifest.xml`, icons, splash screens, resources, Gradle wrapper (`gradlew` / `gradlew.bat`), and synced web assets (`android/app/src/main/assets/public/`).
- `node_modules/@capacitor/android` & `node_modules/@capacitor/core` — Bundled Capacitor Android library dependencies so `android/` builds without needing `npm install` first.
- `src/`, `public/`, `dist/`, `package.json`, `capacitor.config.json`, `vite.config.ts`, `tsconfig.json`, `index.html` — Complete React + TypeScript + Vite source code and production web build.

## Prerequisites
- **Android Studio** (with Android SDK Platform 36 & JDK 21)
- Optional (only if editing `src/` web code): **Node.js** v18+

## Option 1: Build Signed `.aab` Directly in Android Studio
1. Extract this ZIP archive completely.
2. Open **Android Studio** -> **Open** -> select the `android/` folder.
3. Wait for Gradle Sync to finish (JDK 21 recommended).
4. Click **Build > Generate Signed Bundle / APK...**
5. Choose **Android App Bundle** -> click **Next**.
6. Create or select your upload keystore (`.jks`), enter passwords, select **release**, and click **Create**.
7. Output `.aab` path:
   `android/app/release/app-release.aab`

## Option 2: Build `.aab` via Command Line
From inside the extracted `android/` folder:

```bash
cd android
./gradlew bundleRelease
```
(On Windows, run `gradlew.bat bundleRelease`.)

Output `.aab` path:
`android/app/build/outputs/bundle/release/app-release.aab`

## Optional: Rebuild Web Assets After Editing `src/`
If you edit React/TypeScript files in `src/`, run from the project root before building `.aab`:

```bash
npm install
npm run android:sync
```
