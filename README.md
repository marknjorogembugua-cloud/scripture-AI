# Scripture AI

A live scripture detector for churches. While a pastor preaches, the app transcribes
the room audio locally (Whisper), detects spoken scripture references (e.g. "John 3:16" or
"Romans chapter 8 verse 28"), and lets an operator push the full verse text to a
projector/screen.

Two windows:

- **Control** — operator view: live transcript, detected reference candidates
  (confirm/dismiss before they go public), manual verse search, and settings.
- **Display** — the projector output: shows only the verse that's been pushed to it.

See `MVP scope` below for what's implemented vs. deferred.

## Requirements

- Node.js 22+
- A microphone
- ~75-500MB free disk space for the Whisper model (downloaded on first use, not bundled)

No C++ compiler or build toolchain is required — speech-to-text uses
[`whisper-node-addon`](https://www.npmjs.com/package/whisper-node-addon), which ships
prebuilt native binaries for Windows/macOS/Linux.

## Setup

```sh
npm install
npm run dev
```

This opens both windows. On first run, use the Control window's Settings panel to pick a
Whisper model size and click **Load** — it downloads the model into the app's user data
directory (this can take a minute; `base.en` is ~140MB). Once it says "Model ready", pick a
microphone and display, then **Start Listening**.

## Scripts

- `npm run dev` — run the app in development (hot reload)
- `npm run build` — production build (`out/`)
- `npm test` — unit tests (Vitest) for the scripture reference parser, Bible lookup, and
  WAV encoding — the pure, testable logic. The Electron/audio/Whisper integration itself
  is verified by running the app.
- `npm run typecheck` — type-check main/preload/renderer/shared

## MVP scope

Detects **explicit** spoken references only — "John 3:16", "Romans chapter 8 verse 28
through 30", "First Corinthians 13:4". Scripture quoted without stating the reference is
not detected yet. Bible text is the public-domain World English Bible; other translations
(ESV, NIV, etc.) would need a licensed API and aren't included. See
`src/shared/scripture/referenceParser.ts` for the detection rules.

By default, detected verses require operator confirmation in the Control window before
they appear on the Display window — there's an "auto-display" toggle in Settings to skip
that if you trust the detection for your setup.

## Project layout

```
src/
  main/       Electron main process — windows, IPC, Whisper engine, model download
  preload/    contextBridge APIs exposed to each renderer window
  renderer/
    control/  operator UI
    display/  projector UI
  shared/     pure TS shared by main + renderer: scripture parsing, Bible lookup, IPC types
```
