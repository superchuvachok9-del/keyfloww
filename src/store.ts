import { create } from 'zustand'

export type Theme = 'dark' | 'light'
export type Language = 'ru' | 'en'
export type Section = 'overview' | 'practice' | 'learn' | 'statistics' | 'achievements'

type AppState = {
  theme: Theme
  language: Language
  section: Section
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  setLanguage: (language: Language) => void
  setSection: (section: Section) => void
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

export const useAppStore = create<AppState>((set, get) => ({
  theme: readTheme(),
  language: readLanguage(),
  section: 'overview',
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
}))
