import { cpSync, mkdirSync } from 'node:fs';
// Serve the engine, WASM and face model from this application. No camera frames
// or gaze coordinates leave the browser, and no third-party runtime CDN is used.
const destination = new URL('../public/vendor/gaze/', import.meta.url);
mkdirSync(destination, { recursive: true });
cpSync(new URL('../node_modules/webgazer/dist/webgazer.js', import.meta.url), new URL('webgazer.js', destination));
cpSync(new URL('../node_modules/webgazer/LICENSE.md', import.meta.url), new URL('LICENSE.md', destination));
cpSync(new URL('../node_modules/webgazer/dist/mediapipe', import.meta.url), new URL('mediapipe', destination), { recursive: true });
