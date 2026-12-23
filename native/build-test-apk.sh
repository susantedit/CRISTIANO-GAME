#!/bin/bash
# Makes a test app file for a phone. Run in Git Bash: bash native/build-test-apk.sh
set -e; . /h/android-tools/env.sh; cd "$(dirname "$0")"; T=/h/android-tools/godot/editor_data; V=4.8.stable
if [ ! -f "$T/export_templates/$V/android_debug.apk" ]; then mkdir -p "$T/export_templates" && cd "$T/export_templates" && unzip -oq /h/android-tools/dl/templates.tpz && mv templates "$V" && cd - > /dev/null; fi
grep -q android_sdk_path "$T/editor_settings-4.8.tres" || printf '%s\n' 'export/android/java_sdk_path = "H:/android-tools/jdk"' 'export/android/android_sdk_path = "H:/android-tools/sdk"' 'export/android/debug_keystore = "H:/android-tools/debug.keystore"' 'export/android/debug_keystore_user = "androiddebugkey"' 'export/android/debug_keystore_pass = "android"' >> "$T/editor_settings-4.8.tres"
mkdir -p /h/android-tools/out; "$GODOT" --headless --path . --export-debug "Android test" /h/android-tools/out/the-journey-test.apk; ls -la /h/android-tools/out
