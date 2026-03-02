import { create } from "zustand"

import { i18n } from "@/app/i18n"

type ColorSchemePreference = "auto" | "light" | "dark"
type Language = "en" | "id"

interface SettingsState {
  language: Language
  colorSchemePreference: ColorSchemePreference
  setLanguage: (language: Language) => void
  setColorSchemePreference: (preference: ColorSchemePreference) => void
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  language: "en",
  colorSchemePreference: "auto",

  setLanguage: (language) => {
    if (i18n.isInitialized) {
      i18n.changeLanguage(language)
    }
    set({ language })
  },

  setColorSchemePreference: (colorSchemePreference) => {
    set({ colorSchemePreference })
  },
}))
