# KEYFLOW

**KEYFLOW** is a local-first typing trainer for Russian and English, built for the browser with a Windows desktop app planned for a later release.

## Stack

- React 19 + TypeScript
- Vite 6
- Zustand
- Motion
- Lucide
- Web Audio API
- IndexedDB for imported keyboard sound packs

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Current features

### Typing practice
- Russian and English passages, independently selectable from the interface language.
- Timed sessions for 15, 30, and 60 seconds.
- Full-passage mode with manual finish.
- Timer starts on the first typed character.
- Pause, resume, and restart.
- Live WPM, accuracy, error count, and character progress.
- Timed sessions automatically continue through multiple passages.

### Keyboard audio
- Built-in soft, mechanical, and deep sound profiles.
- Volume control and audio toggle.
- Import and manage local Mechvibes ZIP sound packs.
- Sound packs are stored in IndexedDB and do not require a cloud account.

### Progress
- Dashboard with daily activity, current streak, personal best, and activity chart.
- Statistics page with session history and aggregate metrics.
- Learning roadmap with six progressive topics and locally saved completion state.
- Achievements for sessions, speed, accuracy, keystrokes, practice time, and streaks.
- Preferences and progress are stored locally in the browser.

## Roadmap

- Real interactive typing drills for each learning lesson.
- Daily challenges and configurable daily goals.
- Better passage library with genre, difficulty, source, and author metadata.
- Export/import and backup of local progress.
- Accessibility review, reduced-motion support, and keyboard navigation polish.
- PWA support and a Windows desktop build with Tauri 2.

## Notes

- Progress is stored on the current browser/device. Clearing browser data can remove it.
- Imported sound packs are local to the current browser profile.
- No account or paid API is required.
