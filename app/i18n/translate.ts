import type { TOptions } from "i18next"

import { i18n } from "."
import type { TxKeyPath } from "."

/**
 * Translates text.
 * @param {TxKeyPath} key - The i18n key.
 * @param {TOptions} options - The i18n options.
 * @returns {string} - The translated text.
 * @example
 * translate("homeScreen:welcome")
 * translate("homeScreen:step1Description", { devKey: "cmd + d" })
 */
export function translate(key: TxKeyPath, options?: TOptions): string {
  if (i18n.isInitialized) {
    return i18n.t(key, options)
  }
  return key
}
