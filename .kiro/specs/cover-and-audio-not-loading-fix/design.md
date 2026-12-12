# Design Document: Cover and Audio Not Loading Fix

## Overview

The album page renders nothing because `config.js` has a syntax error. The track 2 `riddle` is a double-quoted string spanning four source lines, so the parser rejects the file, `CONFIG` is never defined, and `script.js` throws `ReferenceError: CONFIG is not defined` on its first line.

This design fixes that error and implements the updated behavior:

- `config.js` becomes valid. The riddle is a template literal that keeps its four lines. The `title` field, every `cover` field, and `assets/cover1.jpg` are removed.
- The Disc shows an inline SVG icon instead of a cover image: a key (Icon1) for track 1 and a snowman doodle (Icon2) for track 2.
- The Center_Icon is inert until the current track ends. After the first song ends, clicking the key opens the Riddle_Dialog. The answer `GOLDEN HOURS` unlocks the second song.
- After the second song ends, clicking the snowman opens the Reveal_Card. Image1 jumps out, and clicking it flips to Image2. Image paths come only from `config.js`, and a placeholder is shown when a file is missing or the path is empty.
- The Answer_Input shows letter slots whose count comes from the answer. For `GOLDEN HOURS` the slots are `______ _____` (6 and 5). Input is forced to uppercase A to Z.
- The earlier edits are kept: no title, a commented font-size rule for the "To" text, and a gold hover glow on the clickable Center_Icon in place of the Tip_Line.

Note on requirement 4.2: its slot shape `______ _____` (6 and 5) matches `GOLDEN HOURS`. The slot count is derived from the answer.

The `index.html` / `script.js` / `style.css` / `config.js` structure and the plain `<script>` loading order stay as they are. No build step or framework is added.

## Architecture

The page is one static document. `config.js` defines `CONFIG`, then `script.js` reads it. State lives in a few variables in `script.js` and in `localStorage`.

```mermaid
stateDiagram-v2
    [*] --> Track1Playing: select(0)
    Track1Playing --> Track1Ended: audio ended
    Track1Ended --> RiddleOpen: click Icon1
    RiddleOpen --> Track1Ended: cancel
    RiddleOpen --> RiddleOpen: wrong answer
    RiddleOpen --> Track2Playing: correct answer (store unlock)
    Track2Playing --> Track2Ended: audio ended
    Track2Ended --> RevealOpen: click Icon2
    RevealOpen --> Track2Ended: close
```

Selecting a locked track from the list or the next button also goes to `RiddleOpen`. An `ended` event never changes the current track.

### Modules in `script.js`

Pure helpers are defined at the top level of `script.js` and are also exported for tests through a guarded `if (typeof module !== 'undefined') module.exports = {...}`. DOM wiring uses them.

| Function | Purpose |
|---|---|
| `slotTemplate(answer)` | Builds the display shape, for example `______ _____` |
| `sanitizeAnswer(raw)` | Uppercases and keeps only A to Z, spaces and slot filler handling described below |
| `isCorrect(typed, answer)` | Compares the typed letters with the answer letters |
| `isActivationKey(key)` | True for `Enter` and `" "` only |
| `resolveImage(path, loaded)` | Returns `'image'` or `'placeholder'` |
| `audioErrorMessage(path)` | Returns `"找不到录音：" + path` |
| `nextState(state, event)` | Pure transition for track selection, ended, and clickable flag |

## Components and Interfaces

### config.js

```js
const CONFIG = {
  to: "康豪",
  theme: { bg: "#071a33", deep: "#04101f", blue: "#12396b", gold: "#d4af37", text: "#f4ecd6" },
  fonts: { title: "...", body: "...", url: "..." },
  finale: "生日快乐 🎂\n谢谢你出现在我的世界里。",

  // Reveal images. Put the files at these paths; leave "" to show the placeholder.
  images: { image1: "assets/image1.jpg", image2: "assets/image2.jpg" },

  tracks: [
    { name: "第一封信", audio: "assets/audio/01.m4a", icon: "key",     letter: [ ... ] },
    { name: "第二封信", audio: "assets/audio/02.m4a", icon: "snowman",
      lock: {
        riddle: `You’ll find me where the sun meets the sea;
My colour unfolds as the seasons turn,
Follow the arrival of spring,
Until I return to the earth.`,
        answer: "GOLDEN HOURS",
        hint: "Hint: A specific time period of a day",
        wrong: "Try again or ask me"
      },
      letter: [ ... ] }
  ]
};
```

Changes from the current file:
- The riddle is a template literal with the same four lines.
- `answer` is one string, `GOLDEN HOURS`. The old array of accepted spellings and the `norm` helper are removed.
- `title` and both `cover` fields are removed. `icon` names the inline SVG to draw.
- `images` is added.

### index.html

- The `<header>` keeps only `<p id="to">`. The `<title>For You</title>` document tab text stays, since no on-page title element exists.
- `#label` becomes the Center_Icon button. It contains the inline SVG of the current icon and no `<img>`.
- The viewer modal is reused as the Reveal_Card. Its front face holds Image1 and its back face holds Image2. The old letter text on the back is removed. `#flipTip` is removed.
- The lock dialog's `<input id="answer">` becomes a visible slot display plus a text input (see below).

### Center_Icon (`#label`)

- State is a class: `.ready` is set when the current track has ended and removed on every `select`.
- Without `.ready`, `tabindex="-1"`, `aria-disabled="true"`, `pointer-events:none`, and the click handler returns early.
- With `.ready`, `tabindex="0"`, `cursor:pointer`, and the glow applies.
- Click or an activation key calls `onIconActivate()`: if `cur === 0` open the Riddle_Dialog (if track 2 is locked, otherwise do nothing extra), if `cur === 1` open the Reveal_Card.

CSS for the glow, moved from `.label:hover` to the ready state:

```css
.label.ready:hover,.label.ready:focus-visible{outline:none;border-color:var(--text);
  box-shadow:0 0 6px 2px var(--gold),0 0 18px 6px color-mix(in srgb,var(--gold) 70%,transparent),0 0 36px 10px color-mix(in srgb,var(--gold) 40%,transparent)}
```

The "To" rule keeps its comment:

```css
/* "To 名字" 的字号在这里改（font-size） */
header p{margin:0;color:var(--gold);font-size:1.1rem}
```

### Icons

Two functions return inline SVG strings keyed by `track.icon`: `key` and `snowman` (round body, three circles, stick arms, hat, drawn with a gold stroke and `fill:none` for a doodle look). `select(i)` sets `#label.innerHTML` from this map. No file is requested.

### Riddle_Dialog and Answer_Input

The slots are rendered by a `<div id="slots">` showing the output of `slotTemplate`, laid over a real `<input id="answer">`. The input is the source of truth; the slot row shows typed letters in the first positions and `_` for the rest.

```js
function slotTemplate(answer) {
  return answer.split(' ').map(w => '_'.repeat(w.length)).join(' ');
}
// slotTemplate("GOLDEN HOURS") === "______ _____"

function sanitizeAnswer(raw) {
  return String(raw).toUpperCase().replace(/[^A-Z]/g, '');
}

function isCorrect(typed, answer) {
  return sanitizeAnswer(typed) === sanitizeAnswer(answer);
}
```

Behavior:
- On every `input` event the field value is set to `sanitizeAnswer(value)`. The `maxLength` equals the letter count of the answer (11). Lowercase letters become uppercase, and digits, symbols, spaces, and other scripts are dropped.
- The slot row is drawn by walking `slotTemplate(answer)`: each `_` takes the next typed letter if one exists, and spaces are kept as the single gap.
- `submit` calls `isCorrect`. On success: write `localStorage['unlock1'] = '1'`, close the dialog, fire confetti, and `select(1, true)`. On failure: show `lock.wrong`, play the shake animation, keep the dialog open.
- `#riddle` gets `white-space: pre-line` so the four lines show as lines.
- Cancel hides the dialog and does not change the unlock state.

### Reveal_Card

```html
<div id="viewer" class="modal" hidden>
  <button id="close" class="x" aria-label="关闭">✕</button>
  <div id="flip" class="flip" role="button" tabindex="0" aria-label="翻面">
    <div class="inner">
      <div class="face front" id="img1Face"></div>
      <div class="face back"  id="img2Face"></div>
    </div>
  </div>
</div>
```

- Opening adds a `.pop` class on `#flip` that runs a jump-out keyframe (translate up, scale from 0.3 to 1, small overshoot). `prefers-reduced-motion` turns it into a fade.
- Click or Enter or Space on `#flip` toggles `.turned`. Clicking Image2 flips back with the same toggle.
- The close button and a click on the dark area outside `#flip` hide the modal. Closing also clears `.turned`.

### Image loading and placeholder

`loadFace(el, path)` is called once at page load for each of `images.image1` and `images.image2`:

```js
function resolveImage(path, loaded) {
  return path && loaded ? 'image' : 'placeholder';
}

function loadFace(el, path, label) {
  const show = ok => {
    if (resolveImage(path, ok) === 'image') el.style.backgroundImage = `url("${path}")`;
    else el.classList.add('placeholder'), el.dataset.label = label;
  };
  if (!path) return show(false);
  const probe = new Image();
  probe.onload = () => show(true);
  probe.onerror = () => show(false);
  probe.src = path;
}
```

The placeholder is a CSS gradient with a centered text label from `data-label` (for example `Image1 not found`). The paths are read only from `CONFIG.images`; `script.js` holds no image path literal. Because the probe runs on every page load, a file added later is used on the next load.

### Track flow in `script.js`

```js
audio.addEventListener('ended', () => {
  ended = true;
  $('label').classList.add('ready');   // never selects another track
});
```

- `select(i, play)` clears `ended` and `.ready`, sets the icon, name, and audio source. A locked `i` opens the Riddle_Dialog and does not change `cur`.
- Previous and next call `select(cur ± 1, true)`. List clicks call `select(i, true)`. Selecting an unlocked track sets `audio.currentTime = 0` before play.
- The list shows `🔒 ???` for a locked track.
- The finale code path (`finale()` after the last track ends) is removed, since the end of track 2 now leaves Icon2 clickable instead of opening another dialog. The `#finale` dialog and `again` button are removed with it.
- The audio `error` handler writes `audioErrorMessage(C.tracks[cur].audio)` into `#note`.
- The `title`, `--cover`, and `cover` code is deleted. `$('to').textContent = 'To ' + C.to` stays.

## Data Models

```ts
type Config = {
  to: string;
  theme: Record<string, string>;
  fonts: { title: string; body: string; url?: string };
  images: { image1: string; image2: string };   // "" means use placeholder
  tracks: Track[];
};
type Track = {
  name: string;
  audio: string;
  icon: 'key' | 'snowman';
  lock?: { riddle: string; answer: string; hint?: string; wrong?: string };
  letter: (string | [number, string])[];
};
type PlayerState = {
  cur: number;            // current track index
  ended: boolean;         // current track finished, so Center_Icon is clickable
  riddleOpen: boolean;
  unlocked: boolean[];    // from localStorage 'unlock<i>'
};
```

`localStorage` key `unlock1` holds `'1'` once the second song is unlocked. If storage is blocked, the existing `store` wrapper swallows the error and the unlock lasts for the session.

## Error Handling

| Case | Handling |
|---|---|
| `config.js` syntax error | Prevented by the template literal. A test parses the file. |
| Audio file missing | `#note` shows `找不到录音：<path>` |
| Image path empty or file missing | Placeholder with label on that face only |
| Wrong riddle answer | Wrong-answer text, shake, dialog stays open |
| Non-letter characters typed or pasted | Dropped by `sanitizeAnswer` |
| `localStorage` unavailable | `store` wrapper returns null and ignores writes |
| Icon clicked before track ended | Ignored (no `.ready`) |
| Locked track chosen | Riddle_Dialog opens, current track unchanged |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Slot template matches the answer

For any answer made of one or more uppercase words separated by single spaces, `slotTemplate(answer)` has the same number of words, each word consists only of `_` with the same length as the matching answer word, and words are separated by exactly one space. In particular `slotTemplate("GOLDEN HOURS")` is `"______ _____"`.

**Validates: Requirements 4.2**

### Property 2: Input sanitizing yields uppercase letters only

For any input string, `sanitizeAnswer` returns a string that matches `^[A-Z]*$` and equals the uppercase form of the letters A to Z found in the input, in their original order. Applying it twice gives the same result as applying it once.

**Validates: Requirements 4.3, 4.4**

### Property 3: Only the correct answer unlocks

For any submitted string, `isCorrect(submitted, "GOLDEN HOURS")` is true exactly when the sanitized submission equals `GOLDENHOURS`. When it is true the track unlocks and the dialog closes. When it is false the track stays locked, the dialog stays open, and the wrong-answer message from the Config is shown.

**Validates: Requirements 4.5, 4.8**

### Property 4: Unlock state survives reload

For any unlock of a locked track, after the unlock is stored a fresh page state built from the same `localStorage` reports that track as unlocked, and the track list shows its name instead of the locked label. Before the unlock, the same state reports it as locked.

**Validates: Requirements 4.6, 4.10**

### Property 5: Player state machine rules

For any sequence of events (select track `i`, previous, next, audio ended, correct answer, cancel, wrong answer) starting from the initial state:
- the Center_Icon is clickable exactly when the current track has ended and no select has happened since;
- an audio ended event never changes the current track and never starts playback;
- previous and next move to the adjacent index when it exists and is unlocked;
- selecting a locked track opens the Riddle_Dialog and leaves the current track unchanged;
- after the last track ends, the Center_Icon stays clickable and no other track starts.

**Validates: Requirements 3.1, 3.2, 4.11, 8.1, 8.2, 8.3**

### Property 6: Icon follows the track

For any track index in the Config, selecting it renders the inline SVG named by that track's `icon` in the Center_Icon (key for track 1, snowman for track 2), and the rendered markup contains no `<img>` element.

**Validates: Requirements 2.3, 2.4, 2.5**

### Property 7: Only Enter and Space activate

For any key value, `isActivationKey(key)` is true exactly when the key is `Enter` or `" "`. For any key value and any state, the Center_Icon and the Reveal_Card act on the key only if `isActivationKey` is true, and the Center_Icon additionally requires the clickable state.

**Validates: Requirements 3.5, 5.5**

### Property 8: Flip parity

For any number n of activations of the Reveal_Card starting from the front face, Image2 is showing exactly when n is odd, and Image1 is showing when n is even.

**Validates: Requirements 5.2, 5.3**

### Property 9: Image fallback decision

For any path string and any load result, `resolveImage(path, loaded)` returns `'image'` exactly when the path is non-empty and the load succeeded, and returns `'placeholder'` in every other case. The decision for Image1 and Image2 is independent of each other.

**Validates: Requirements 6.3, 6.4, 6.5, 6.6**

### Property 10: To text format

For any `to` value in the Config, the To_Text equals `"To " + to`.

**Validates: Requirements 7.3**

### Property 11: Audio error message format

For any audio path string, `audioErrorMessage(path)` equals `"找不到录音：" + path`.

**Validates: Requirements 7.4**

## Testing Strategy

### Property-based tests

Library: `fast-check` with Node's built-in test runner (`node --test`) or Vitest in run mode (`vitest --run`). Each property test runs at least 100 iterations and carries the tag `Feature: cover-and-audio-not-loading-fix, Property N: <title>`.

- Properties 1, 2, 3, 7, 9, 10, 11 call the pure helpers directly.
- Property 5 builds a small model of `nextState` and drives it with random event lists from `fc.array(fc.oneof(...))`.
- Properties 4, 6, and 8 use jsdom with a stubbed `Audio` and an in-memory `localStorage`.

### Unit and smoke tests (example-based)

- `config.js` loads in a `vm` context and defines `CONFIG`; the riddle splits into four non-empty lines (1.1, 1.2).
- `CONFIG` has no `title` and no track has `cover` (1.6, 2.2); no source file mentions `cover1.jpg` (2.1); `images.image1` and `images.image2` exist (6.1); `script.js` contains no literal `assets/image` path (6.2).
- jsdom load of `index.html` finishes without an error and shows the To_Text, first track name, and track list (1.3, 1.4); no tip line and no title element (3.4, 7.1).
- `style.css` has one `header p` rule with a comment that contains `font-size` (7.2) and a `.label.ready:hover` rule with `box-shadow` (3.3).
- Clicking play sets the audio source of the selected track (1.5). Clicking Icon1 after the first track ends opens the dialog with the riddle (4.1). Unlock starts the second track (4.7). Cancel keeps it locked (4.9). Clicking Icon2 after the second track ends opens the Reveal_Card with the jump-out class (5.1). Close button and outside click hide it (5.4). Choosing an unlocked track plays from time 0 (8.4).

Property tests are not used for CSS, animation, or the visual look of the icons. Those are checked by the example tests above and by opening the page in a browser.
