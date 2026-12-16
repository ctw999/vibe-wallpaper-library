import { cpSync } from 'node:fs'
import { defineConfig } from 'vite'

// Serve the matching MediaPipe runtime from this site, including in offline builds.
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/vision/wasm', {recursive:true})
export default defineConfig({base:'./'})
