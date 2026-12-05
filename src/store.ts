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

const readTheme = (): Theme => {
  const saved = localStorage.getItem('keyflow-theme')
  return saved === 'light' ? 'light' : 'dark'
}

const readLanguage = (): Language => {
  return localStorage.getItem('keyflow-language') === 'en' ? 'en' : 'ru'
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: readTheme(),
  language: readLanguage(),
  section: 'overview',
  setTheme: (theme) => {
    localStorage.setItem('keyflow-theme', theme)
    set({ theme })
  },
  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('keyflow-theme', theme)
    set({ theme })
  },
  setLanguage: (language) => {
    localStorage.setItem('keyflow-language', language)
    set({ language })
  },
  setSection: (section) => set({ section }),
}))