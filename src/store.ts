import { create } from 'zustand'

export type Theme = 'dark' | 'light'
export type Language = 'ru' | 'en'
export type SoundProfile = 'soft' | 'mechanical' | 'deep'
export type Section = 'overview' | 'practice' | 'learn' | 'statistics' | 'achievements'

type AppState = {
  theme: Theme
  language: Language
  section: Section
  practiceLanguage: Language
  soundEnabled: boolean
  soundProfile: SoundProfile
  soundVolume: number
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  setLanguage: (language: Language) => void
  setSection: (section: Section) => void
  setPracticeLanguage: (language: Language) => void
  setSoundEnabled: (enabled: boolean) => void
  setSoundProfile: (profile: SoundProfile) => void
  setSoundVolume: (volume: number) => void
}

// Preferences must never prevent the UI from responding if browser storage is unavailable.
const readPreference = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const savePreference = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The app remains usable for this session even when persistence is blocked.
  }
}

const readTheme = (): Theme => readPreference('keyflow-theme') === 'light' ? 'light' : 'dark'
const readLanguage = (): Language => readPreference('keyflow-language') === 'en' ? 'en' : 'ru'
const readPracticeLanguage = (): Language => readPreference('keyflow-practice-language') === 'en' ? 'en' : 'ru'
const readSoundEnabled = (): boolean => readPreference('keyflow-sound-enabled') !== 'false'
const readSoundProfile = (): SoundProfile => {
  const value = readPreference('keyflow-sound-profile')
  return value === 'soft' || value === 'deep' ? value : 'mechanical'
}
const readSoundVolume = (): number => {
  const value = Number(readPreference('keyflow-sound-volume'))
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.35
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: readTheme(),
  language: readLanguage(),
  section: 'overview',
  practiceLanguage: readPracticeLanguage(),
  soundEnabled: readSoundEnabled(),
  soundProfile: readSoundProfile(),
  soundVolume: readSoundVolume(),
  setTheme: (theme) => {
    set({ theme })
    savePreference('keyflow-theme', theme)
  },
  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark'
    set({ theme })
    savePreference('keyflow-theme', theme)
  },
  setLanguage: (language) => {
    set({ language })
    savePreference('keyflow-language', language)
  },
  setSection: (section) => set({ section }),
  setPracticeLanguage: (practiceLanguage) => {
    set({ practiceLanguage })
    savePreference('keyflow-practice-language', practiceLanguage)
  },
  setSoundEnabled: (soundEnabled) => {
    set({ soundEnabled })
    savePreference('keyflow-sound-enabled', String(soundEnabled))
  },
  setSoundProfile: (soundProfile) => {
    set({ soundProfile })
    savePreference('keyflow-sound-profile', soundProfile)
  },
  setSoundVolume: (soundVolume) => {
    const safeVolume = Math.max(0, Math.min(1, soundVolume))
    set({ soundVolume: safeVolume })
    savePreference('keyflow-sound-volume', String(safeVolume))
  },
}))
