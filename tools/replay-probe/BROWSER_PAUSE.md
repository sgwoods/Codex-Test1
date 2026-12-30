# G4.2 Aurora browser pause and focus

Baseline 2679676eb6dbbc2d5d49c7d5924bbfe20458a9e6. From the checkout root
with the installed Playwright Chromium and local Node dependencies:

    node tools/replay-probe/browser-pause.js
    node --test tools/replay-probe/rescue.test.js tools/replay-probe/input.test.js

The first command runs assertions and prints the receipt after cleanup.
The second passed 8/8. [Measured receipt](browser-pause-evidence.json)
includes method and built index SHA-256, Chromium version, sampled input,
UI, clocks, RNG and trusted focus events. The receipt is one observation,
not a golden position test: held duration uses browser wall time.

## Observations

Chromium 145.0.7632.6, Aurora stage 1, seed 1979, controlled clock.
Playwright held Right and Space, pressed P, and moved focus into an empty
iframe. Key releases occurred inside that browsing context, not on the game.
Focus returned to the canvas and Playwright clicked the resume button.

- Paused at sim and stage time 1.62 s with one shot. A 400 ms advance
  preserved the sampled state. Blur cleared both held keys, reduced velocity
  from 198.07 to zero and set a 240 ms reset hold. Refocus plus 300 ms of
  paused stepping did not consume it.
- After 500 ms resumed, x stayed 156.53, shots stayed at one and the hold
  expired. Fresh Left and Space moved the player and fired shot two.
- Control without blur: P paused and resumed with Right still held. Position
  advanced from 143.93 to 156.25 over 150 ms after resume.
- Active blur did not pause. After refocus and 350 ms, x stayed 156.25.
  Both blur/focus pairs were trusted and both window_blur reset events
  reported held keys and motion. Pause button label and aria-pressed matched
  the runtime at every sample. No page errors during the exercise.

## Isolation and limits

The builder runs inside a fresh probe-local directory with checkout sources
linked read-only by convention and separate output paths. A dedicated
listenHarness lease allocated 127.0.0.1:8780 while the preview retained 8785.
The test verifies served root, PID, harness mode and commit. withHarnessPage
launches a fresh headless browser with offline routing: only same-origin
GET/HEAD allowed, service workers blocked and WebSockets closed. No shared
profile, deployed build, synthetic blur dispatch or runtime changes.

This qualifies browser focus transfer between browsing contexts, not OS
application switching, background-tab visibility, native frame pacing,
audio suspension, or capture/rescue in Chromium. For replay, record the
reset reason and its ordering relative to pause and key edges: the same
pause command with and without blur gave different held-key outcomes.
