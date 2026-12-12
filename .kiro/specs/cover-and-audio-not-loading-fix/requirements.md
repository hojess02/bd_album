# Requirements Document

## Introduction

The birthday album page (`index.html`, `script.js`, `config.js`, `style.css`) currently renders nothing. The `riddle` string in `config.js` (lines 42-45) is a double-quoted string that spans several lines, which is a JavaScript syntax error. `CONFIG` is never defined, so `script.js` throws `ReferenceError: CONFIG is not defined` and no cover, track name, or audio handler works. Fixing this syntax error is the core of this spec.

This spec also changes the page behavior. The `cover1.jpg` disc cover is replaced by icons. After the first song ends, the user clicks a key icon (icon1) to see a riddle. A correct answer, GOLDEN HOURS, unlocks the second song. The second song uses a snowman doodle icon (icon2). After the second song ends, clicking icon2 makes image1 jump out, and clicking image1 flips it to image2. The paths of image1 and image2 are set in `config.js`, and a placeholder is shown when a file is missing.

Earlier requirements stay in force: no title, a font-size comment for the "To" text, a hover glow on the clickable center icon in place of the tip line, and a valid `config.js`.

## Glossary

- **Album_Page**: The web page made of `index.html`, `script.js`, `config.js`, and `style.css`.
- **Config**: The `CONFIG` object defined in `config.js`.
- **Config_File**: The file `config.js`.
- **Disc**: The round center element of the player that shows the current track's icon.
- **Center_Icon**: The icon shown in the middle of the Disc for the current track.
- **Icon1**: The key icon that belongs to the first song and opens the riddle.
- **Icon2**: The snowman doodle icon that belongs to the second song and triggers image1.
- **Riddle_Dialog**: The modal dialog that shows the riddle text, the Answer_Input, and the submit and cancel buttons.
- **Answer_Input**: The text field inside the Riddle_Dialog, displayed as letter slots in the shape "______ _____".
- **Correct_Answer**: The string `GOLDEN HOURS`, stored in the Config.
- **First_Song**: The track played from `assets/audio/01.m4a`.
- **Second_Song**: The track played from `assets/audio/02.m4a`.
- **Image1**: The first image of the final reveal, with its path set in the Config.
- **Image2**: The second image of the final reveal, shown on the back of Image1 after the flip, with its path set in the Config.
- **Image_Placeholder**: A visible substitute graphic with a text label that the Album_Page shows when the file of Image1 or Image2 cannot be loaded.
- **Reveal_Card**: The element that shows Image1 on its front face and Image2 on its back face.
- **To_Text**: The "To ..." line at the top of the Album_Page.
- **Tip_Line**: The former text line "点一下中间的封面 ✉" under the Disc.

## Requirements

### Requirement 1: Page loads without errors

**User Story:** As a visitor, I want the page to load without script errors, so that the cover area, track name, and audio controls work.

#### Acceptance Criteria

1. THE Config_File SHALL parse as valid JavaScript and define `CONFIG`.
2. THE Config_File SHALL express the riddle text as a single valid string value that preserves the four original riddle lines, using `\n` escapes, a template literal, or concatenated string pieces.
3. WHEN `index.html` is opened, THE Album_Page SHALL finish running `script.js` without a JavaScript error in the browser console.
4. WHEN the Album_Page has loaded, THE Album_Page SHALL display the To_Text, the first track's name, and the track list.
5. WHEN the user clicks the play button, THE Album_Page SHALL play the audio file of the selected track.
6. THE Config_File SHALL contain no `title` field.

### Requirement 2: Icon replaces disc cover

**User Story:** As the album owner, I want the disc to show an icon instead of the cover1.jpg image, so that the page no longer depends on cover image files.

#### Acceptance Criteria

1. THE Album_Page SHALL display an icon on the Disc and SHALL NOT reference `assets/cover1.jpg` in `index.html`, `script.js`, `style.css`, or the Config.
2. THE Config_File SHALL contain no `cover` field for any track.
3. WHILE the First_Song is the current track, THE Album_Page SHALL display Icon1 as the Center_Icon.
4. WHILE the Second_Song is the current track, THE Album_Page SHALL display Icon2 as the Center_Icon.
5. THE Album_Page SHALL render Icon1 as a key and Icon2 as a snowman doodle without loading an external image file.

### Requirement 3: Center icon availability and hover glow

**User Story:** As a visitor, I want the Center_Icon to react only when it can be used, so that I know when to click it.

#### Acceptance Criteria

1. WHILE the current track has not finished playing, THE Album_Page SHALL keep the Center_Icon unresponsive to clicks.
2. WHEN the current track finishes playing, THE Album_Page SHALL mark the Center_Icon as clickable.
3. WHILE the Center_Icon is clickable, WHEN the mouse hovers over or keyboard focus reaches the Center_Icon, THE Album_Page SHALL display a gold glow around the Center_Icon.
4. THE Album_Page SHALL omit the Tip_Line.
5. WHILE the Center_Icon is clickable, THE Album_Page SHALL allow activation of the Center_Icon with the Enter key and the Space key.

### Requirement 4: Key icon riddle unlocks second song

**User Story:** As a visitor, I want to click the key icon after the first song and solve a riddle, so that the second song unlocks.

#### Acceptance Criteria

1. WHEN the user clicks Icon1 after the First_Song has finished, THE Album_Page SHALL open the Riddle_Dialog with the riddle text from the Config.
2. THE Riddle_Dialog SHALL display the Answer_Input as letter slots separated by one gap, in the shape "______ _____" (6 slots, then 5 slots, for GOLDEN HOURS), where the slot count of each word matches the corresponding word of the Correct_Answer.
3. WHEN the user types a letter in the Answer_Input, THE Answer_Input SHALL convert the letter to uppercase.
4. IF the user types a character that is not a letter A to Z, THEN THE Answer_Input SHALL discard that character.
5. WHEN the user submits an answer equal to the Correct_Answer, THE Album_Page SHALL close the Riddle_Dialog and unlock the Second_Song.
6. WHEN the Second_Song becomes unlocked, THE Album_Page SHALL store the unlock state in `localStorage`.
7. WHEN the Second_Song is unlocked through the Riddle_Dialog, THE Album_Page SHALL start playing the Second_Song.
8. IF the user submits an answer that differs from the Correct_Answer, THEN THE Riddle_Dialog SHALL show the wrong-answer message from the Config and remain open.
9. WHEN the user clicks the cancel button, THE Album_Page SHALL close the Riddle_Dialog and keep the Second_Song locked.
10. WHILE the Second_Song is locked, THE Album_Page SHALL show the Second_Song in the track list as locked.
11. WHEN the First_Song finishes, THE Album_Page SHALL NOT start the Second_Song automatically.

### Requirement 5: Snowman icon final reveal

**User Story:** As a visitor, I want the second song to end with a surprise, so that the album has a final reveal.

#### Acceptance Criteria

1. WHEN the user clicks Icon2 after the Second_Song has finished, THE Album_Page SHALL show the Reveal_Card with Image1 jumping out with an animation.
2. WHEN the user clicks Image1, THE Reveal_Card SHALL flip to show Image2.
3. WHEN the user clicks Image2 on the flipped Reveal_Card, THE Reveal_Card SHALL flip back to show Image1.
4. WHEN the user clicks the close button or the area outside the Reveal_Card, THE Album_Page SHALL close the Reveal_Card.
5. WHILE the Reveal_Card is shown, THE Album_Page SHALL allow flipping with the Enter key and the Space key.

### Requirement 6: Configurable reveal images with placeholder

**User Story:** As the album owner, I want to set the Image1 and Image2 paths in config.js, so that I can add the image files later without editing code.

#### Acceptance Criteria

1. THE Config SHALL contain a configurable path for Image1 and a configurable path for Image2.
2. THE Album_Page SHALL read the Image1 and Image2 paths from the Config only.
3. IF the file at the Image1 path cannot be loaded, THEN THE Album_Page SHALL display the Image_Placeholder on the front face of the Reveal_Card.
4. IF the file at the Image2 path cannot be loaded, THEN THE Album_Page SHALL display the Image_Placeholder on the back face of the Reveal_Card.
5. IF an image path in the Config is empty, THEN THE Album_Page SHALL display the Image_Placeholder for that image.
6. WHEN an image file becomes available at its configured path, THE Album_Page SHALL display that file in place of the Image_Placeholder on the next page load.

### Requirement 7: Earlier layout requirements preserved

**User Story:** As the album owner, I want the earlier layout requests kept, so that the fixes do not undo past changes.

#### Acceptance Criteria

1. THE Album_Page SHALL display no title element and SHALL NOT read a title value from the Config.
2. THE Album_Page SHALL render the To_Text with a font size set by one rule in `style.css`, and THE rule SHALL carry a comment that names the font-size property to change.
3. THE Album_Page SHALL show the text "To " followed by the `to` value from the Config in the To_Text.
4. WHEN the audio file of a track cannot be loaded, THE Album_Page SHALL show the message "找不到录音：" followed by the file path.

### Requirement 8: Playback controls with new flow

**User Story:** As a visitor, I want the playback controls to keep working with the new flow, so that I can still move between songs.

#### Acceptance Criteria

1. WHEN the user clicks the previous or next button, THE Album_Page SHALL select the adjacent track.
2. IF the user selects a locked track, THEN THE Album_Page SHALL open the Riddle_Dialog.
3. WHEN the Second_Song finishes, THE Album_Page SHALL keep Icon2 clickable and SHALL NOT start another track.
4. WHEN the user selects a track that is already unlocked, THE Album_Page SHALL play that track from its start.
