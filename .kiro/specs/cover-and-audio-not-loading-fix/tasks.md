# Implementation Plan: Cover and Audio Not Loading Fix

## Overview

The plan fixes the `config.js` syntax error first, then adds the pure helpers in `script.js` that hold the testable logic, then updates `index.html` and `style.css`, and finally wires the DOM behavior in `script.js`. The language is JavaScript, with plain `<script>` loading and no build step for the page. Tests use `fast-check` and `jsdom` with Node's built-in runner (`node --test`), and live in a `tests/` folder.

## Tasks

- [x] 1. Fix config.js and update its data shape
  - [x] 1.1 Rewrite `config.js` as valid JavaScript
    - Make the track 2 `riddle` a template literal that keeps the four original lines
    - Change `lock.answer` to the single string `"GOLDEN HOURS"` and remove the accepted-spelling array and the `norm` helper
    - Remove the `title` field and every `cover` field
    - Add `icon: "key"` to track 1 and `icon: "snowman"` to track 2
    - Add `images: { image1: "assets/image1.jpg", image2: "assets/image2.jpg" }`
    - Keep `to`, `theme`, `fonts`, `finale`, track names, audio paths, `hint`, `wrong`, and the letters
    - _Requirements: 1.1, 1.2, 1.6, 2.2, 4.5, 6.1_

  - [ ]* 1.2 Write unit tests for `config.js`
    - Load the file in a `vm` context and assert `CONFIG` is defined
    - Assert the riddle splits into four non-empty lines
    - Assert `CONFIG` has no `title`, no track has `cover`, and `images.image1` and `images.image2` exist
    - _Requirements: 1.1, 1.2, 1.6, 2.2, 6.1_

- [x] 2. Set up test tooling
  - [x] 2.1 Add `package.json` and a jsdom page loader
    - Create `package.json` with `fast-check` and `jsdom` as devDependencies and the script `"test": "node --test tests/"`
    - Create `tests/helpers/loadPage.js` that loads `index.html` into jsdom, runs `config.js` and `script.js`, stubs `Audio`/`HTMLMediaElement` play and pause, provides an in-memory `localStorage`, and returns the window
    - _Requirements: 1.3_

- [x] 3. Implement pure helpers in script.js
  - [x] 3.1 Add helpers and a guarded export to `script.js`
    - Add `slotTemplate`, `sanitizeAnswer`, `isCorrect`, `isActivationKey`, `resolveImage`, `audioErrorMessage`, and `nextState` at the top level
    - Add `if (typeof module !== 'undefined') module.exports = {...}` so tests can import them
    - Make sure the file still runs in a browser without `module`
    - _Requirements: 3.1, 3.2, 3.5, 4.2, 4.3, 4.4, 4.5, 5.5, 6.3, 6.4, 6.5, 7.4, 8.1, 8.2, 8.3_

  - [ ]* 3.2 Write property test for slot template
    - **Property 1: Slot template matches the answer**
    - **Validates: Requirements 4.2**

  - [ ]* 3.3 Write property test for input sanitizing
    - **Property 2: Input sanitizing yields uppercase letters only**
    - **Validates: Requirements 4.3, 4.4**

  - [ ]* 3.4 Write property test for answer checking
    - **Property 3: Only the correct answer unlocks**
    - **Validates: Requirements 4.5, 4.8**

  - [ ]* 3.5 Write property test for activation keys
    - **Property 7: Only Enter and Space activate**
    - **Validates: Requirements 3.5, 5.5**

  - [ ]* 3.6 Write property test for image fallback decision
    - **Property 9: Image fallback decision**
    - **Validates: Requirements 6.3, 6.4, 6.5, 6.6**

  - [ ]* 3.7 Write property test for To text format
    - **Property 10: To text format**
    - **Validates: Requirements 7.3**

  - [ ]* 3.8 Write property test for audio error message
    - **Property 11: Audio error message format**
    - **Validates: Requirements 7.4**

  - [ ]* 3.9 Write property test for the player state machine
    - **Property 5: Player state machine rules**
    - Drive `nextState` with random event lists from `fc.array(fc.oneof(...))`
    - **Validates: Requirements 3.1, 3.2, 4.11, 8.1, 8.2, 8.3**

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Update markup and styles
  - [x] 5.1 Update `index.html`
    - Keep only `<p id="to">` in the header and keep `<title>For You</title>`
    - Turn `#label` into the Center_Icon button with no `<img>`, `tabindex="-1"` and `aria-disabled="true"` by default
    - Replace the lock dialog input with a `#slots` display over a real `<input id="answer">`
    - Rebuild the viewer as the Reveal_Card with `#flip`, `#img1Face`, `#img2Face`, and the close button; remove the old letter text and `#flipTip`
    - Remove the `#finale` dialog, the `again` button, the Tip_Line, and any `cover1.jpg` reference
    - _Requirements: 2.1, 3.4, 4.2, 5.1, 7.1_

  - [x] 5.2 Update `style.css`
    - Replace the `--cover` disc background with an icon layout; remove every `cover1.jpg` reference
    - Add `.label` default as inert (`pointer-events:none`) and `.label.ready` with `cursor:pointer`
    - Add the gold glow rule on `.label.ready:hover` and `.label.ready:focus-visible` using `box-shadow`
    - Keep one `header p` rule with the comment `/* "To 名字" 的字号在这里改（font-size） */`
    - Add `#riddle{white-space:pre-line}`, slot display styles, the `.pop` jump-out keyframes with a `prefers-reduced-motion` fade, the `.turned` flip, and the `.placeholder` gradient with `data-label` text
    - _Requirements: 2.1, 3.1, 3.3, 4.2, 5.1, 5.2, 6.3, 6.4, 7.2_

- [x] 6. Wire behavior in script.js
  - [x] 6.1 Add icons, track selection, and Center_Icon state
    - Add `key` and `snowman` inline SVG strings (gold stroke, `fill:none`) keyed by `track.icon`
    - In `select(i, play)`, clear `ended` and `.ready`, set `#label.innerHTML` from the icon map, set the track name and audio source, and set `currentTime = 0` for unlocked tracks
    - On audio `ended`, set `ended` and add `.ready`; never select or play another track
    - Make the Center_Icon click and Enter/Space handlers return early unless `.ready`, then call `onIconActivate()` (track 1 opens the Riddle_Dialog, track 2 opens the Reveal_Card); keep `tabindex` and `aria-disabled` in sync with `.ready`
    - Make previous, next, and list clicks call `select`; a locked track opens the Riddle_Dialog and leaves `cur` unchanged; show `🔒 ???` for locked tracks in the list
    - _Requirements: 1.4, 1.5, 2.3, 2.4, 2.5, 3.1, 3.2, 3.5, 4.10, 4.11, 8.1, 8.2, 8.3, 8.4_

  - [x] 6.2 Implement the Riddle_Dialog, slot input, and unlock
    - Render the riddle text from the Config and the slot row from `slotTemplate`, filling typed letters in order
    - On each `input` event set the value to `sanitizeAnswer(value)` and set `maxLength` to the answer's letter count
    - On submit, use `isCorrect`: on success store `localStorage['unlock1'] = '1'` through the `store` wrapper, close the dialog, fire confetti, and call `select(1, true)`; on failure show `lock.wrong`, run the shake animation, and keep the dialog open
    - Cancel closes the dialog and leaves the unlock state unchanged
    - Read the stored unlock state at startup
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10_

  - [x] 6.3 Implement the Reveal_Card and image placeholders
    - Add `loadFace(el, path, label)` using `resolveImage` and an `Image` probe; call it at page load for `CONFIG.images.image1` and `CONFIG.images.image2` only, with no image path literal in `script.js`
    - Opening adds `.pop` on `#flip`; click or Enter/Space toggles `.turned`; close button and outside click hide the modal and clear `.turned`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 6.4 Remove obsolete code and keep earlier edits
    - Delete the `title`, `--cover`, `cover`, and `finale()` code paths and the `#finale` and `again` handlers
    - Keep `$('to').textContent = 'To ' + C.to`
    - Set the audio `error` handler to write `audioErrorMessage(C.tracks[cur].audio)` into `#note`
    - Confirm no source file mentions `cover1.jpg`
    - _Requirements: 1.3, 2.1, 7.1, 7.3, 7.4_

  - [ ]* 6.5 Write property test for icon rendering
    - **Property 6: Icon follows the track**
    - Use jsdom; for each track index select it and check the Center_Icon markup has the right SVG and no `<img>`
    - **Validates: Requirements 2.3, 2.4, 2.5**

  - [ ]* 6.6 Write property test for unlock persistence
    - **Property 4: Unlock state survives reload**
    - Use jsdom with an in-memory `localStorage`; reload the page state and check the lock and list label
    - **Validates: Requirements 4.6, 4.10**

  - [ ]* 6.7 Write property test for flip parity
    - **Property 8: Flip parity**
    - Use jsdom; activate `#flip` n times and check `.turned` equals odd n
    - **Validates: Requirements 5.2, 5.3**

  - [ ]* 6.8 Write jsdom flow tests
    - Page loads without error and shows the To_Text, first track name, and list (1.3, 1.4); no tip line and no title element (3.4, 7.1)
    - Play sets the selected track's audio source (1.5)
    - Icon1 click after the first track ends opens the dialog with the riddle (4.1); correct answer unlocks and starts track 2 (4.7); cancel keeps it locked (4.9); first track ending does not start track 2 (4.11)
    - Icon2 click after the second track ends opens the Reveal_Card with `.pop` (5.1); close button and outside click hide it (5.4)
    - Missing or empty image path shows the placeholder on that face only (6.3, 6.4, 6.5)
    - Audio error shows `找不到录音：` plus the path (7.4); choosing an unlocked track plays from time 0 (8.4)
    - _Requirements: 1.3, 1.4, 1.5, 3.4, 4.1, 4.7, 4.9, 4.11, 5.1, 5.4, 6.3, 6.4, 6.5, 7.1, 7.4, 8.4_

  - [ ]* 6.9 Write static checks for source files
    - No source file mentions `cover1.jpg` (2.1); `script.js` has no literal `assets/image` path (6.2)
    - `style.css` has one `header p` rule with a comment containing `font-size` (7.2) and a `.label.ready:hover` rule with `box-shadow` (3.3)
    - _Requirements: 2.1, 3.3, 6.2, 7.2_

- [x] 7. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Requirement 4.2 shows the slot shape `______ _____` (6 and 5 letters), which `slotTemplate` derives from the answer `GOLDEN HOURS`
- Property tests run at least 100 iterations and carry the tag `Feature: cover-and-audio-not-loading-fix, Property N: <title>`
- CSS, animation, and the look of the icons are not property-tested; check them in a browser

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.2"] },
    { "id": 6, "tasks": ["6.1"] },
    { "id": 7, "tasks": ["6.2"] },
    { "id": 8, "tasks": ["6.3"] },
    { "id": 9, "tasks": ["6.4"] },
    { "id": 10, "tasks": ["6.5", "6.6", "6.7", "6.8", "6.9"] },
    { "id": 11, "tasks": ["7"] }
  ]
}
```
