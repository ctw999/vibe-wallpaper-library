#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
api="$sdk/platforms/android-34/android.jar"
export JAVA_HOME="${NOEL_JAVA_HOME:-$(/usr/libexec/java_home -v 17)}"
export PATH="$JAVA_HOME/bin:$sdk/build-tools/34.0.0:$PATH"
mkdir -p build ../release/apk
work=$(mktemp -d build/browser.XXXXXX)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/page" "$work/res/drawable" "$work/res/values"
cp ../release/html/vibe-wallpaper-library.html "$work/page/tablet.html"
cp res/values/values.xml "$work/res/values/"
cp res/drawable/appmark.xml "$work/res/drawable/icon.xml"
aapt2 compile --dir "$work/res" -o "$work/res.zip"
aapt2 link -I "$api" --manifest browser/AndroidManifest.xml -0 html -A "$work/page" -o "$work/base.apk" "$work/res.zip"
javac --release 8 -encoding UTF-8 -classpath "$api" -d "$work/classes" browser/OpenPage.java
jar cf "$work/app.jar" -C "$work/classes" .
d8 --min-api 28 --lib "$api" --output "$work" "$work/app.jar"
(cd "$work"; zip -q base.apk classes.dex)
zipalign -f 4 "$work/base.apk" "$work/aligned.apk"
apk='../release/apk/vibe-wallpaper-browser.apk'
apksigner sign --ks .signing/noel.p12 --ks-pass file:.signing/password --v4-signing-enabled false --out "$apk" "$work/aligned.apk"
apksigner verify --verbose "$apk"
zipalign -c 4 "$apk"
unzip -p "$apk" assets/tablet.html | cmp - ../release/html/vibe-wallpaper-library.html
ls -lh "$apk"
