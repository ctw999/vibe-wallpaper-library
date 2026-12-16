#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
tools="$sdk/build-tools/34.0.0"
api="$sdk/platforms/android-34/android.jar"
export JAVA_HOME="${NOEL_JAVA_HOME:-$(/usr/libexec/java_home -v 17)}"
export PATH="$JAVA_HOME/bin:$tools:$PATH"
mkdir -p build ../release/apk
work=$(mktemp -d build/apk.XXXXXX)
trap 'rm -rf -- "$work"' EXIT
node export.mjs
aapt2 compile --dir res -o "$work/res.zip"
aapt2 link --java "$work" -I "$api" --manifest AndroidManifest.xml -A assets -A build/assets -o "$work/base.apk" "$work/res.zip"
javac --release 8 -encoding UTF-8 -classpath "$api" -d "$work/classes" src/noel/tree/*.java "$work"/noel/tree/R.java
jar cf "$work/app.jar" -C "$work/classes" .
d8 --min-api 28 --lib "$api" --output "$work" "$work/app.jar"
(cd "$work"; zip -q base.apk classes.dex)
zipalign -f 4 "$work/base.apk" "$work/aligned.apk"
umask 077
mkdir -p .signing
if [[ ! -f .signing/noel.p12 ]]; then
  openssl rand -hex 32 > .signing/password
  keytool -genkeypair -keystore .signing/noel.p12 -storetype PKCS12 -alias noel \
    -storepass:file .signing/password -validity 10000 -keyalg RSA -keysize 3072 -dname "CN=Noel Wallpaper"
fi
apk='../release/apk/vibe-wallpaper-library.apk'
apksigner sign --ks .signing/noel.p12 --ks-pass file:.signing/password --v4-signing-enabled false --out "$apk" "$work/aligned.apk"
apksigner verify --verbose "$apk"
zipalign -c 4 "$apk"
chmod 644 "$apk"
ls -lh "$apk"
