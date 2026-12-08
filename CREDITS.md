# Third-Party Asset Credits & Provenance

This file documents the license status and attribution status for third-party sprites, props, scenery media, and ambient audio bundled inside `public/`.

## 1. Companion Sprites & Pixel Scenery (`public/pets/`, `public/props/`, `public/scenes/pixel-*`)

- **Oneko Cat (`public/pets/oneko/`)**
  - Upstream: `adryd325/oneko.js`
  - License: MIT License (preserve copyright and license notice; attribution included in Customize UI and this file).
- **Akita Pup, Red Fox, Red Panda, Forest Spirit, Bandit Raccoon, Pixel Props (`public/pets/{dog,fox,panda,totoro,raccoon}/`, `public/props/`, `public/scenes/pixel-library-bg.png`, `public/scenes/pixel-library-fg.png`, `public/scenes/pixel-winter-bg.png`)**
  - Upstream: `tonybaloney/vscode-pets`
  - License: MIT License (preserve MIT copyright/permission notice; attribution shown in Customize UI).
- **Pocket Shimeji & Chibi Scholar (`public/pets/shimeji/`, `public/pets/miku/`)**
  - Upstream: `webmeji`
  - License: The Unlicense (public domain dedication). Note: inspect character IP considerations (`shimeji` / `miku` fan depictions) if redistributing commercially.

## 2. Photography & Public Domain Scenery (`public/scenes/`)

- **Main Reading Room (`public/scenes/reading-room.jpg`)**
  - Author/Source: Carol M. Highsmith / Library of Congress
  - License: Public Domain.
- **Wikimedia Commons Scenes (`kyoto-cafe.jpg`, `kyoto-dusk-river.jpg`, `forest-mist.jpg`, `ryoanji-garden.jpg`)**
  - Recorded licenses in `src/lib/studio/presets.ts`:
    - `kyoto-cafe.jpg`: Wikimedia Commons (CC BY-SA 4.0)
    - `kyoto-dusk-river.jpg`: Wikimedia Commons (CC BY-SA 4.0)
    - `forest-mist.jpg`: Wikimedia Commons (CC BY 2.0)
    - `ryoanji-garden.jpg`: Wikimedia Commons (CC BY-SA 2.0)
  - Action required for strict CC-BY / CC-BY-SA compliance: backfill the exact photographer names, Wikimedia Commons file URLs, and license links in `presets.ts` and this file so attribution matches the ShareAlike / BY requirements.

## 3. Assets Requiring Provenance Verification / Replacement Before Commercial Redistribution

- **Meow Category Wallpapers & Loops (`public/scenes/meow/*`: 8 scenes / 10 files)**
  - Currently credited generically as `"Pinterest · Meow"` in `src/lib/studio/presets.ts` (`dancing-night-cat.mp4`, `four-cats-gang.mp4`, `sunset-selfie-cat.jpg`, `sleepy-doorcam-cat.jpg`, `peeping-kitten.jpg`, `snowy-leopard-paw.jpg`, `sakura-leopard-paw.jpg`, `nightvision-beer-cat.jpg`).
  - Pinterest pins do not grant a redistribution license. Verify original creator rights/CC status or replace these files with verified CC0/CC-BY/self-created media before broad distribution.
- **Bundled Ambient Audio (`public/sounds/*`: 8 files)**
  - Files: `cafe.mp3`, `fireplace-crackle.mp3`, `fireplace-rumble.mp3`, `keyboard.ogg`, `night.mp3`, `rain.mp3`, `singing-bowl.m4a`, `soft-bell.m4a`.
  - No upstream author or license file is currently recorded in the repository. Add exact Freesound / OpenGameArt / self-recorded attribution and license records (CC0 / CC BY) or replace unverified files.
