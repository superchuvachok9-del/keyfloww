# KEYFLOW architecture

## Product decisions

- Content combines original editorial passages and public-domain literature.
- The interface language and typing-passage language are independent.
- Keyboard audio offers selectable local sound profiles and volume controls.
- Progress is local-first. The data layer must be replaceable by a future sync adapter without changing feature UI.

## Feature boundaries

```text
src/
  features/
    content/       Passage catalog, genres, difficulty, language metadata
    practice/      Session state, timing, input analysis, WPM and accuracy
    audio/         Local Web Audio sound engine and profiles
    progress/      Session history, personal records, streak calculations
    challenges/    Daily tasks, achievement definitions and unlock rules
  storage/         Versioned local persistence and future migration adapters
  store.ts         Small application-wide preferences and navigation state
```

The current implementation keeps the existing practice screen in `TypingPractice.tsx` while the first feature boundaries are introduced. New code should move into the feature folders as each area is expanded, avoiding a risky all-at-once rewrite.

## Data contracts

### Practice session
- id: stable unique identifier
- startedAt / completedAt: ISO timestamps
- passageId and passageLanguage
- mode: timed or full passage
- durationSeconds
- typedCharacters, correctCharacters, errors
- wpm and accuracy

### Passage
- id, language, title, author, source
- genre and difficulty
- estimatedCharacters
- text
- license: original or public-domain
- sourceUrl for public-domain editions

### Preferences
- interfaceLanguage
- practiceLanguage
- theme
- soundEnabled
- soundProfile: soft, mechanical, deep
- soundVolume: 0..1

## Local-first persistence

Use browser local storage for preferences and small records in the first release. Keep reads defensive and writes non-blocking. Introduce a versioned storage envelope before adding more progress data:

- schemaVersion
- updatedAt
- preferences
- sessions
- achievements
- challengeState

A future cloud sync layer should implement the same repository contract and merge by stable record IDs. The UI must not depend directly on a cloud provider.

## Delivery sequence

1. **Foundation:** independent practice language, persisted sound preferences, local synthesized audio. (In progress)
2. **Content library:** longer passages, genres, difficulty, original works and verified public-domain sources, non-repeating selection.
3. **Progress:** robust session repository, per-language personal records, streaks and statistics.
4. **Motivation:** daily challenges and achievement unlocks based on saved session data.
5. **Learning:** error analysis and adaptive exercises from real typing history.
6. **Polish:** settings page, keyboard visualizer, accessibility, responsive behavior and regression checks.

## Quality rules

- Do not use em dash or en dash in typing passage content. Use ordinary punctuation and hyphen where appropriate.
- Never label generated/original content as a quotation from a real author.
- Public-domain passages must carry author and edition/source metadata.
- Audio is optional, local, and must never block typing input.
- Respect reduced-motion preferences.
- Persist completed sessions only once and never lose an active session because storage is unavailable.
