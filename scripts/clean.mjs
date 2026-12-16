import {rmSync} from 'node:fs'

// Resolve relative to this script so invoking it elsewhere never cleans the caller's directory.
for (const path of ['dist', 'release', 'android/build', 'public/standalone.html', 'public/vision/wasm']) {
  rmSync(new URL('../' + path, import.meta.url), {recursive: true, force: true})
}
