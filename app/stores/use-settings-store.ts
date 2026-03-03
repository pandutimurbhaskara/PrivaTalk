import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

import { i18n } from "@/app/i18n"
import { mmkvStorage } from "./storage"

type ColorSchemePreference = "auto" | "light" | "dark"
type Language = "en" | "id"

interface SettingsState {
  language: Language
  colorSchemePreference: ColorSchemePreference
  setLanguage: (language: Language) => void
  setColorSchemePreference: (preference: ColorSchemePreference) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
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
    }),
    {
      name: "settings-store",
      storage: createJSONStorage(() => mmkvStorage),
      onRehydrateStorage: () => (state) => {
        if (state && i18n.isInitialized) {
          i18n.changeLanguage(state.language)
        }
      },
    },
  ),
)
