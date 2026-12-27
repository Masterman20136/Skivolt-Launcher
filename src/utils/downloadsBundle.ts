import JSZip from 'jszip';
import {
  AdvancedScriptConfig,
  LauncherOptions,
  ModLoader,
  ModRecord,
} from '../types/launcher';
import { buildAndroidProjectFiles } from './mobileAndroidProject';

export const DESKTOP_FILENAME = 'download_for_desktop.py';
export const MOBILE_ZIP_FILENAME = 'download_for_mobile_android.zip';

export const ANDROID_SETTINGS_GRADLE = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "SkivoltLauncher"
include(":app")
`;

export const ANDROID_ROOT_GRADLE = `plugins {
    id("com.android.application") version "8.7.3" apply false
}
`;

export const ANDROID_GRADLE_PROPERTIES = `org.gradle.jvmargs=-Xmx2g -Dfile.encoding=UTF-8
android.useAndroidX=false
`;

export const GITHUB_APK_WORKFLOW_YML = `name: Build Skivolt Launcher Android APK

on:
  workflow_dispatch:
  push:
    branches:
      - main
    paths:
      - 'android/**'
      - '.github/workflows/build-android-apk.yml'

permissions:
  contents: read

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v3

      - name: Install Android NDK, CMake 3.22.1 & SDK 35
        run: |
          yes | sdkmanager --licenses >/dev/null || true
          sdkmanager "platforms;android-35" "build-tools;35.0.0" "cmake;3.22.1" "ndk;27.0.12077973"

      - name: Set up Gradle 8.10.2
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10.2'

      - name: Build GL4ES (libgl4es.so) for arm64-v8a
        working-directory: android
        run: |
          SDK_DIR="\${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
          export ANDROID_NDK_HOME="$SDK_DIR/ndk/27.0.12077973"
          chmod +x build_runtime_arm64.sh
          bash build_runtime_arm64.sh

      - name: Build Skivolt Launcher debug APK
        working-directory: android
        run: gradle assembleDebug --no-daemon

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: SkivoltLauncher-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`;

export interface ArchiveEntry {
  path: string;
  content: string;
}

export function buildMobileReadme(
  options: LauncherOptions,
  selectedVersion: string,
  modLoader: ModLoader,
  ramGb: number
): string {
  return `Skivolt Launcher — Mobile (Android) Bundle
==========================================
Synced profile: ${options.username} · Minecraft ${selectedVersion} · ${modLoader} · ${ramGb} GB RAM

How to get the installable .apk using GitHub (no Android Studio needed):
1. Extract this zip into your GitHub repository root (keep the android/ and .github/ folders).
2. Commit and push to GitHub.
3. Open Actions -> "Build Skivolt Launcher Android APK" -> Run workflow.
4. When it turns green, download "SkivoltLauncher-debug-apk" and install app-debug.apk on your phone.

Note about playing the 3D game:
- GitHub Actions builds libgl4es.so and the APK automatically.
- To boot Minecraft's 3D window inside the app, also supply ARM64 libjvm.so (OpenJDK)
  and liblwjgl.so (LWJGL3) in android/app/src/main/jniLibs/arm64-v8a/ or import your
  ARM64 runtime .zip inside Skivolt Launcher -> "Import Runtime .zip".
`;
}

export function buildMobileArchiveEntries(
  options: LauncherOptions,
  selectedVersion: string,
  config: AdvancedScriptConfig,
  modLoader: ModLoader,
  mods: ModRecord[]
): ArchiveEntry[] {
  const ramGb = Math.max(1, Math.min(12, Math.round(config.ramGb || 4)));
  const projectFiles = buildAndroidProjectFiles(
    options,
    selectedVersion,
    config,
    modLoader,
    mods
  );

  return [
    ...projectFiles.map((f) => ({
      path: `android/${f.path}`,
      content: f.content,
    })),
    { path: 'android/settings.gradle.kts', content: ANDROID_SETTINGS_GRADLE },
    { path: 'android/build.gradle.kts', content: ANDROID_ROOT_GRADLE },
    { path: 'android/gradle.properties', content: ANDROID_GRADLE_PROPERTIES },
    { path: '.github/workflows/build-android-apk.yml', content: GITHUB_APK_WORKFLOW_YML },
    {
      path: 'README_MOBILE.txt',
      content: buildMobileReadme(options, selectedVersion, modLoader, ramGb),
    },
  ];
}

export async function createMobileZipBlob(
  options: LauncherOptions,
  selectedVersion: string,
  config: AdvancedScriptConfig,
  modLoader: ModLoader,
  mods: ModRecord[]
): Promise<Blob> {
  const zip = new JSZip();
  const entries = buildMobileArchiveEntries(options, selectedVersion, config, modLoader, mods);
  for (const entry of entries) {
    zip.file(entry.path, entry.content);
  }
  return zip.generateAsync({ type: 'blob' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined') {
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
