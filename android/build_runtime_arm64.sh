#!/usr/bin/env bash
set -euo pipefail

# Builds Skivolt Launcher's standalone ARM64 OpenGL-to-GLES bridge (libgl4es.so)
# and copies it into app/src/main/jniLibs/arm64-v8a/.

: "${ANDROID_NDK_HOME:?Set ANDROID_NDK_HOME to your Android NDK path first}"

OUT_DIR="$(pwd)/app/src/main/jniLibs/arm64-v8a"
WORK_DIR="$(pwd)/.skivolt-native-build"
API_LEVEL=26

mkdir -p "$OUT_DIR" "$WORK_DIR"

echo "1) Building GL4ES (libgl4es.so) for arm64-v8a..."
if [ ! -d "$WORK_DIR/gl4es" ]; then
  git clone --depth 1 https://github.com/ptitSeb/gl4es.git "$WORK_DIR/gl4es"
fi

cmake -S "$WORK_DIR/gl4es" -B "$WORK_DIR/gl4es-build" \
  -DCMAKE_TOOLCHAIN_FILE="$ANDROID_NDK_HOME/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a \
  -DANDROID_PLATFORM="android-$API_LEVEL" \
  -DNOX11=ON -DGLX_STUBS=ON -DEGL_WRAPPER=ON -DNOEGL=OFF \
  -DCMAKE_BUILD_TYPE=Release

cmake --build "$WORK_DIR/gl4es-build" -j"$(nproc)"

GL_SO="$(find "$WORK_DIR/gl4es-build" -type f -name 'libGL.so*' | head -n 1 || true)"
if [ -z "$GL_SO" ]; then
  echo "ERROR: libGL.so not found after GL4ES build"
  exit 1
fi

cp "$GL_SO" "$OUT_DIR/libgl4es.so"
echo "Copied $GL_SO -> $OUT_DIR/libgl4es.so"
ls -lh "$OUT_DIR"