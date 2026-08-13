"use client"

/**
 * Backward-compatibility shim.
 *
 * The full keyboard shortcuts editor now lives inside the Settings dialog
 * (see `SettingsDialog.tsx`). Old callers that import `ShortcutsDialogProvider`
 * or `useShortcutsDialog` still work — they are transparently rewritten to
 * target the "shortcuts" tab inside the new settings screen.
 */

import {
  SettingsDialogProvider,
  useSettingsDialog,
} from "@/components/SettingsDialog"

export { SettingsDialogProvider as ShortcutsDialogProvider }

export function useShortcutsDialog() {
  const base = useSettingsDialog()
  return {
    get isOpen() {
      return base.isOpen
    },
    open: () => base.open("shortcuts"),
    close: () => base.close(),
  }
}
