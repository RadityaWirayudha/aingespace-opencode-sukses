"use client"

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  X,
  RotateCcw,
  Keyboard,
  AlertCircle,
  User,
  Palette,
  Shield,
  Info,
  Mail,
  Crown,
  Moon,
  Sun,
  Monitor,
  Eye,
  EyeOff,
  Lock,
  Globe,
  HardDrive,
  FileText,
  ExternalLink,
  LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  ACTIONS,
  chordFromEvent,
  formatChord,
  hasCustomBindings,
  isDefault,
  resetAll,
  resetBinding,
  setBinding,
  useKeymap,
  type ActionDef,
  type ActionId,
} from "@/features/terminal/keybindings"

/* ------------------------------------------------------------------
   PROVIDER
-------------------------------------------------------------------*/

interface SettingsDialogValue {
  isOpen: boolean
  defaultTab?: SettingsTab
  open: (tab?: SettingsTab) => void
  close: () => void
}

export type SettingsTab =
  | "account"
  | "shortcuts"
  | "appearance"
  | "privacy"
  | "about"

const SettingsDialogContext = createContext<SettingsDialogValue | null>(null)

export function SettingsDialogProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [defaultTab, setDefaultTab] = useState<SettingsTab | undefined>(undefined)

  const value = useMemo<SettingsDialogValue>(
    () => ({
      isOpen,
      defaultTab,
      open: (tab?: SettingsTab) => {
        setDefaultTab(tab)
        setIsOpen(true)
      },
      close: () => setIsOpen(false),
    }),
    [isOpen, defaultTab]
  )

  return (
    <SettingsDialogContext.Provider value={value}>
      {children}
      {isOpen && (
        <SettingsDialog
          defaultTab={defaultTab}
          onClose={() => {
            setIsOpen(false)
            setDefaultTab(undefined)
          }}
        />
      )}
    </SettingsDialogContext.Provider>
  )
}

export function useSettingsDialog(): SettingsDialogValue {
  const ctx = useContext(SettingsDialogContext)
  if (!ctx) {
    throw new Error("useSettingsDialog must be used within SettingsDialogProvider")
  }
  return ctx
}

/* ------------------------------------------------------------------
   APPEARANCE PERSISTENCE
-------------------------------------------------------------------*/

const APPEARANCE_KEY = "purpspace:appearance"

interface AppearancePrefs {
  theme: "light" | "dark" | "system"
  accentColor: string
  terminalFontSize: number
  sidebarWidth: number
  showHiddenFiles: boolean
  reducedMotion: boolean
}

const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: "dark",
  accentColor: "purple",
  terminalFontSize: 13,
  sidebarWidth: 232,
  showHiddenFiles: false,
  reducedMotion: false,
}

let cachedAppearance: AppearancePrefs = DEFAULT_APPEARANCE

function readAppearance(): AppearancePrefs {
  if (cachedAppearance) return cachedAppearance
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY)
    if (!raw) {
      cachedAppearance = DEFAULT_APPEARANCE
      return cachedAppearance
    }
    const parsed = JSON.parse(raw)
    cachedAppearance = { ...DEFAULT_APPEARANCE, ...parsed }
  } catch {
    cachedAppearance = DEFAULT_APPEARANCE
  }
  return cachedAppearance
}

function writeAppearance(patch: Partial<AppearancePrefs>) {
  const next = { ...readAppearance(), ...patch }
  cachedAppearance = next
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next))
  } catch {}
}

/* ------------------------------------------------------------------
   PRIVACY PERSISTENCE
-------------------------------------------------------------------*/

const PRIVACY_KEY = "purpspace:privacy"

interface PrivacyPrefs {
  telemetry: boolean
  crashReports: boolean
  autoUpdate: boolean
  clipboardSync: boolean
  localDataRetention: number
}

const DEFAULT_PRIVACY: PrivacyPrefs = {
  telemetry: true,
  crashReports: true,
  autoUpdate: true,
  clipboardSync: false,
  localDataRetention: 30,
}

let cachedPrivacy: PrivacyPrefs = DEFAULT_PRIVACY

function readPrivacy(): PrivacyPrefs {
  if (cachedPrivacy) return cachedPrivacy
  try {
    const raw = localStorage.getItem(PRIVACY_KEY)
    if (!raw) {
      cachedPrivacy = DEFAULT_PRIVACY
      return cachedPrivacy
    }
    const parsed = JSON.parse(raw)
    cachedPrivacy = { ...DEFAULT_PRIVACY, ...parsed }
  } catch {
    cachedPrivacy = DEFAULT_PRIVACY
  }
  return cachedPrivacy
}

function writePrivacy(patch: Partial<PrivacyPrefs>) {
  const next = { ...readPrivacy(), ...patch }
  cachedPrivacy = next
  try {
    localStorage.setItem(PRIVACY_KEY, JSON.stringify(next))
  } catch {}
}

/* ------------------------------------------------------------------
   SHARED UI HELPERS
-------------------------------------------------------------------*/

function TabButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  id: SettingsTab
  active: boolean
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-2 w-full px-3 py-2 text-xs text-left rounded-md transition-colors",
        active
          ? "bg-white/[0.06] text-foreground"
          : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]"
      )}
    >
      <Icon className={cn("size-4 shrink-0", active && "text-purple")} />
      <span className="font-medium truncate">{label}</span>
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-purple" />
      )}
    </button>
  )
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description?: string
}) {
  return (
    <div className="flex items-start gap-2.5 mb-4">
      <span className="size-8 rounded-lg bg-purple/10 border border-purple/20 flex items-center justify-center shrink-0">
        <Icon className="size-4 text-purple" />
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-[12px] text-zinc-500 mt-0.5">{description}</p>
        )}
      </div>
    </div>
  )
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-white/[0.04] last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-foreground">{label}</p>
        {description && (
          <p className="text-[11px] text-zinc-500 mt-0.5">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function ToggleSwitch({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple/50",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-purple" : "bg-white/[0.08]"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-0.5"
        )}
      />
    </button>
  )
}

function SelectField<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; icon?: React.ComponentType<{ className?: string }> }[]
}) {
  return (
    <div className="flex items-center gap-1 p-0.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
      {options.map((opt) => {
        const Icon = opt.icon
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors",
              active
                ? "bg-white/[0.08] text-foreground shadow-sm"
                : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            {Icon && <Icon className="size-3" />}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------
   KEYBOARD SHORTCUTS TAB (migrated from KeyboardShortcutsDialog)
-------------------------------------------------------------------*/

function ShortcutRow({
  action,
  chord,
  custom,
  recording,
  error,
  onRecord,
  onCancel,
  onReset,
}: {
  action: ActionDef
  chord: string
  custom: boolean
  recording: boolean
  error: string | null
  onRecord: () => void
  onCancel: () => void
  onReset: () => void
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 px-3 py-2.5 rounded-lg border transition-colors",
        recording
          ? "bg-purple/5 border-purple/40"
          : "bg-white/[0.02] border-white/[0.05]"
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[13px] font-semibold text-foreground">
            {action.label}
          </span>
          {custom && (
            <span className="text-[10px] font-medium text-purple bg-purple/10 border border-purple/30 rounded px-1.5 py-px">
              kustom
            </span>
          )}
        </div>
        <p className="text-[11px] text-zinc-500 mt-0.5">{action.description}</p>
        {error && (
          <p className="flex items-center gap-1 text-[11px] text-destructive mt-1.5">
            <AlertCircle className="size-3 shrink-0" />
            {error}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <kbd
          aria-live={recording ? "polite" : undefined}
          className={cn(
            "inline-flex items-center justify-center min-w-[104px] h-7 px-2 rounded-md border text-[11px] font-mono",
            recording
              ? "border-purple text-purple animate-pulse"
              : "border-white/[0.08] bg-bm-terminal text-foreground"
          )}
        >
          {recording ? "tekan kombinasi…" : formatChord(chord)}
        </kbd>

        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] text-zinc-400"
          onClick={recording ? onCancel : onRecord}
        >
          {recording ? "Batal" : "Ubah"}
        </Button>

        {custom && !recording && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Reset pintasan ${action.label}`}
            className="h-7 px-2 text-[11px] text-zinc-400"
            onClick={onReset}
          >
            <RotateCcw className="size-3" />
          </Button>
        )}
      </div>
    </div>
  )
}

function KeyboardShortcutsTab() {
  const keymap = useKeymap()
  const [recording, setRecording] = useState<ActionId | null>(null)
  const [error, setError] = useState<{ id: ActionId; reason: string } | null>(
    null
  )
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [search, setSearch] = useState("")

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const out: { name: string; actions: ActionDef[] }[] = []
    for (const action of ACTIONS) {
      if (
        q &&
        !action.label.toLowerCase().includes(q) &&
        !action.description.toLowerCase().includes(q) &&
        !action.group.toLowerCase().includes(q)
      ) {
        continue
      }
      let group = out.find((g) => g.name === action.group)
      if (!group) {
        group = { name: action.group, actions: [] }
        out.push(group)
      }
      group.actions.push(action)
    }
    return out
  }, [search])

  useEffect(() => {
    if (!recording) return
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()

      if (e.key === "Escape") {
        setRecording(null)
        setError(null)
        return
      }

      const chord = chordFromEvent(e)
      if (!chord) return

      const result = setBinding(recording, chord)
      if (!result.ok) {
        setError({ id: recording, reason: result.reason })
        return
      }
      setRecording(null)
      setError(null)
    }
    document.addEventListener("keydown", onKeyDown, true)
    return () => document.removeEventListener("keydown", onKeyDown, true)
  }, [recording])

  const customised = hasCustomBindings(keymap)
  const hasResults = groups.some((g) => g.actions.length > 0)

  return (
    <div className="flex flex-col h-full">
      <SectionHeader
        icon={Keyboard}
        title="Pintasan Keyboard"
        description="Sesuaikan kombinasi tombol untuk setiap aksi. Klik Ubah lalu tekan kombinasi baru."
      />

      <div className="relative mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari pintasan…"
          className="w-full h-8 pl-8 pr-3 rounded-md bg-white/[0.03] border border-white/[0.06] text-xs text-foreground placeholder:text-zinc-500 outline-none focus:border-purple/40 focus:bg-white/[0.05] transition-colors"
        />
        <Keyboard className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-500" />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin pr-1 space-y-5">
        {!hasResults ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <SearchEmptyState query={search} />
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.name}>
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-2">
                {group.name}
              </h4>
              <div className="space-y-1.5">
                {group.actions.map((action) => (
                  <ShortcutRow
                    key={action.id}
                    action={action}
                    chord={keymap[action.id]}
                    custom={!isDefault(action.id, keymap)}
                    recording={recording === action.id}
                    error={error?.id === action.id ? error.reason : null}
                    onRecord={() => {
                      setRecording(action.id)
                      setError(null)
                    }}
                    onCancel={() => {
                      setRecording(null)
                      setError(null)
                    }}
                    onReset={() => {
                      resetBinding(action.id)
                      setError(null)
                    }}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/[0.06]">
        <Button
          variant="ghost"
          size="sm"
          disabled={!customised}
          onClick={() => {
            if (!confirmingReset) {
              setConfirmingReset(true)
              return
            }
            resetAll()
            setConfirmingReset(false)
            setError(null)
          }}
          className={cn(
            "gap-1.5 text-[12px]",
            confirmingReset ? "text-destructive" : "text-zinc-400"
          )}
        >
          <RotateCcw className="size-3.5" />
          {confirmingReset
            ? "Klik lagi untuk konfirmasi reset"
            : "Reset semua ke bawaan"}
        </Button>

        <div className="text-[11px] font-mono text-zinc-500">
          {ACTIONS.length} total · {ACTIONS.filter((a) => !isDefault(a.id, keymap)).length} diubah
        </div>
      </div>
    </div>
  )
}

function SearchEmptyState({ query }: { query: string }) {
  return (
    <>
      <div className="size-12 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mb-3">
        <Keyboard className="size-5 text-zinc-500" />
      </div>
      <p className="text-[12px] font-medium text-zinc-400">Tidak ditemukan</p>
      <p className="text-[11px] text-zinc-500 mt-1">
        Tidak ada pintasan yang cocok dengan &ldquo;{query}&rdquo;
      </p>
    </>
  )
}

/* ------------------------------------------------------------------
   ACCOUNT TAB
-------------------------------------------------------------------*/

function AccountTab() {
  const user = useMemo(
    () => ({
      name: "Pengguna PurpSpace",
      email: "user@purpspace.app",
      plan: "Pro",
      avatarUrl: null as string | null,
      memberSince: "Januari 2026",
      workspacesUsed: 3,
      workspacesLimit: 10,
      storageUsed: "2.4 GB",
      storageLimit: "20 GB",
    }),
    []
  )

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-thin pr-1">
      <SectionHeader
        icon={User}
        title="Akun"
        description="Kelola informasi profil dan langganan Anda."
      />

      <div className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] mb-6">
        <div className="size-14 rounded-xl bg-gradient-to-br from-purple to-violet flex items-center justify-center ring-2 ring-white/[0.08] shrink-0">
          <span className="text-base font-bold text-white">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-foreground truncate">
              {user.name}
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-[10px] font-semibold text-amber-400">
              <Crown className="size-3" />
              {user.plan}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-zinc-500">
            <Mail className="size-3" />
            <span className="text-[12px] truncate">{user.email}</span>
          </div>
          <p className="text-[11px] text-zinc-600 mt-0.5">
            Bergabung sejak {user.memberSince}
          </p>
        </div>
        <Button variant="outline" size="sm">
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Workspace
            </span>
            <HardDrive className="size-3.5 text-zinc-500" />
          </div>
          <p className="text-lg font-bold text-foreground">
            {user.workspacesUsed}
            <span className="text-sm font-normal text-zinc-500">
              /{user.workspacesLimit}
            </span>
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-white/[0.05] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple to-violet rounded-full"
              style={{ width: `${(user.workspacesUsed / user.workspacesLimit) * 100}%` }}
            />
          </div>
        </div>
        <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Storage
            </span>
            <HardDrive className="size-3.5 text-zinc-500" />
          </div>
          <p className="text-lg font-bold text-foreground">
            {user.storageUsed}
            <span className="text-sm font-normal text-zinc-500">
              /{user.storageLimit}
            </span>
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-white/[0.05] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"
              style={{ width: "12%" }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden">
        <SettingRow
          label="Kelola Langganan"
          description="Tingkatkan paket, kelola billing, dan lihat riwayat invoice."
        >
          <Button variant="outline" size="sm">
            <ExternalLink className="size-3" />
            Kelola
          </Button>
        </SettingRow>
        <SettingRow
          label="Keamanan Akun"
          description="Ubah password, aktifkan 2FA, dan kelola sesi login."
        >
          <Button variant="outline" size="sm">
            <Lock className="size-3" />
            Keamanan
          </Button>
        </SettingRow>
        <SettingRow
          label="Integrasi GitHub"
          description="Hubungkan akun GitHub untuk workspace dan repositori."
        >
          <Button variant="outline" size="sm" className="text-green-400 border-green-500/30 bg-green-500/10">
            Terhubung
          </Button>
        </SettingRow>
      </div>

      <div className="mt-6">
        <Button
          variant="destructive"
          size="sm"
          className="w-full h-9 border border-destructive/30"
        >
          <LogOut className="size-3.5" />
          Keluar dari Akun
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   APPEARANCE TAB
-------------------------------------------------------------------*/

function AppearanceTab() {
  const [prefs, setPrefs] = useState<AppearancePrefs>(readAppearance())

  const update = (patch: Partial<AppearancePrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      writeAppearance(next)
      return next
    })
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-thin pr-1">
      <SectionHeader
        icon={Palette}
        title="Tampilan"
        description="Sesuaikan tema, warna, dan ukuran elemen antarmuka."
      />

      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden mb-6">
        <SettingRow
          label="Tema Aplikasi"
          description="Pilih mode tampilan yang nyaman untuk mata Anda."
        >
          <SelectField
            value={prefs.theme}
            onChange={(v) => update({ theme: v })}
            options={[
              { value: "light", label: "Terang", icon: Sun },
              { value: "dark", label: "Gelap", icon: Moon },
              { value: "system", label: "Sistem", icon: Monitor },
            ]}
          />
        </SettingRow>
        <SettingRow
          label="Warna Aksen"
          description="Warna utama untuk penekanan dan fokus."
        >
          <div className="flex items-center gap-1.5">
            {[
              { name: "purple", color: "#9333ea" },
              { name: "blue", color: "#3b82f6" },
              { name: "green", color: "#22c55e" },
              { name: "pink", color: "#ec4899" },
              { name: "orange", color: "#f97316" },
            ].map((accent) => (
              <button
                key={accent.name}
                type="button"
                onClick={() => update({ accentColor: accent.name })}
                className={cn(
                  "size-6 rounded-full ring-2 transition-all",
                  prefs.accentColor === accent.name
                    ? "ring-offset-2 ring-offset-bm-pane scale-110"
                    : "ring-transparent hover:scale-105"
                )}
                style={{ backgroundColor: accent.color, '--tw-ring-color': accent.color } as React.CSSProperties}
                aria-label={`Warna aksen ${accent.name}`}
              />
            ))}
          </div>
        </SettingRow>
        <SettingRow
          label="Ukuran Font Terminal"
          description={`${prefs.terminalFontSize}px — ukuran teks di dalam terminal.`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                update({ terminalFontSize: Math.max(10, prefs.terminalFontSize - 1) })
              }
              className="size-7 rounded-md border border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:text-foreground hover:bg-white/[0.06] transition-colors font-mono text-sm"
            >
              −
            </button>
            <span className="w-10 text-center text-[12px] font-mono font-semibold text-foreground">
              {prefs.terminalFontSize}
            </span>
            <button
              type="button"
              onClick={() =>
                update({ terminalFontSize: Math.min(24, prefs.terminalFontSize + 1) })
              }
              className="size-7 rounded-md border border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:text-foreground hover:bg-white/[0.06] transition-colors font-mono text-sm"
            >
              +
            </button>
          </div>
        </SettingRow>
      </div>

      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-3">
        File Explorer
      </h4>
      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden mb-6">
        <SettingRow
          label="Tampilkan File Tersembunyi"
          description="Tampilkan file dan folder yang diawali dengan titik."
        >
          <div className="flex items-center gap-2">
            {prefs.showHiddenFiles ? (
              <Eye className="size-4 text-zinc-400" />
            ) : (
              <EyeOff className="size-4 text-zinc-600" />
            )}
            <ToggleSwitch
              checked={prefs.showHiddenFiles}
              onChange={(v) => update({ showHiddenFiles: v })}
            />
          </div>
        </SettingRow>
      </div>

      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-3">
        Aksesibilitas
      </h4>
      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden">
        <SettingRow
          label="Gerakan Dikurangi"
          description="Kurangi animasi dan transisi di seluruh antarmuka."
        >
          <ToggleSwitch
            checked={prefs.reducedMotion}
            onChange={(v) => update({ reducedMotion: v })}
          />
        </SettingRow>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   PRIVACY TAB
-------------------------------------------------------------------*/

function PrivacyTab() {
  const [prefs, setPrefs] = useState<PrivacyPrefs>(readPrivacy())

  const update = (patch: Partial<PrivacyPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      writePrivacy(next)
      return next
    })
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-thin pr-1">
      <SectionHeader
        icon={Shield}
        title="Privasi & Keamanan"
        description="Kendalikan data yang dikumpulkan dan bagaimana aplikasi berperilaku."
      />

      <div className="flex items-center gap-2 p-3 rounded-lg mb-5 bg-blue-500/10 border border-blue-500/20">
        <Shield className="size-4 text-blue-400 shrink-0" />
        <p className="text-[11px] text-blue-300 leading-relaxed">
          Data Anda dienkripsi secara end-to-end. Kami tidak pernah menjual data pengguna.
        </p>
      </div>

      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden mb-6">
        <SettingRow
          label="Telemetri Penggunaan"
          description="Kirim data penggunaan anonim untuk membantu perbaikan fitur."
        >
          <ToggleSwitch
            checked={prefs.telemetry}
            onChange={(v) => update({ telemetry: v })}
          />
        </SettingRow>
        <SettingRow
          label="Laporan Kerusakan"
          description="Kirim laporan crash anonim saat terjadi kesalahan fatal."
        >
          <ToggleSwitch
            checked={prefs.crashReports}
            onChange={(v) => update({ crashReports: v })}
          />
        </SettingRow>
        <SettingRow
          label="Pembaruan Otomatis"
          description="Unduh dan pasang pembaruan secara otomatis di latar belakang."
        >
          <ToggleSwitch
            checked={prefs.autoUpdate}
            onChange={(v) => update({ autoUpdate: v })}
          />
        </SettingRow>
        <SettingRow
          label="Sinkronisasi Clipboard Lintas Mesin"
          description="Sinkronkan clipboard antar perangkat yang login dengan akun yang sama."
        >
          <ToggleSwitch
            checked={prefs.clipboardSync}
            onChange={(v) => update({ clipboardSync: v })}
          />
        </SettingRow>
      </div>

      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-3">
        Retensi Data
      </h4>
      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden mb-6">
        <SettingRow
          label="Penyimpanan Data Lokal"
          description={`Hapus data lokal yang lebih tua dari ${prefs.localDataRetention} hari.`}
        >
          <select
            value={prefs.localDataRetention}
            onChange={(e) => update({ localDataRetention: Number(e.target.value) })}
            className="h-7 px-2.5 rounded-md bg-white/[0.03] border border-white/[0.06] text-[11px] text-foreground outline-none focus:border-purple/40 transition-colors"
          >
            <option value={7}>7 hari</option>
            <option value={30}>30 hari</option>
            <option value={90}>90 hari</option>
            <option value={365}>1 tahun</option>
            <option value={0}>Selamanya</option>
          </select>
        </SettingRow>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="sm" className="h-9">
          <FileText className="size-3.5" />
          Kebijakan Privasi
        </Button>
        <Button variant="outline" size="sm" className="h-9">
          <Globe className="size-3.5" />
          Pusat Keamanan
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   ABOUT TAB
-------------------------------------------------------------------*/

function AboutTab() {
  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-thin pr-1">
      <SectionHeader
        icon={Info}
        title="Tentang PurpSpace"
        description="Informasi versi, dependensi, dan cara berkontribusi."
      />

      <div className="flex flex-col items-center text-center p-6 rounded-xl bg-gradient-to-b from-purple/[0.08] to-transparent border border-white/[0.06] mb-6">
        <div className="size-16 rounded-2xl bg-gradient-to-br from-purple to-violet flex items-center justify-center ring-2 ring-white/[0.1] shadow-xl shadow-purple/20 mb-4">
          <span className="text-2xl font-black text-white tracking-tighter">PS</span>
        </div>
        <h2 className="text-base font-bold text-foreground">PurpSpace Desktop</h2>
        <div className="flex items-center gap-2 mt-1">
          <code className="px-2 py-0.5 rounded bg-white/[0.06] text-[11px] font-mono text-zinc-400 border border-white/[0.05]">
            v1.0.0
          </code>
          <span className="text-[11px] font-mono text-green-400">stable</span>
        </div>
        <p className="text-[12px] text-zinc-500 mt-3 max-w-xs">
          IDE multi-terminal cerdas dengan agent AI untuk produktivitas pengembang.
          Dibuat dengan ❤️ untuk komunitas.
        </p>
      </div>

      <div className="space-y-0 rounded-xl bg-white/[0.02] border border-white/[0.06] overflow-hidden mb-6">
        <SettingRow label="Versi Electron" description="Shell desktop native.">
          <code className="px-2 py-0.5 rounded bg-white/[0.04] text-[11px] font-mono text-zinc-400">
            32.x
          </code>
        </SettingRow>
        <SettingRow label="Versi Next.js" description="Framework rendering.">
          <code className="px-2 py-0.5 rounded bg-white/[0.04] text-[11px] font-mono text-zinc-400">
            15.x
          </code>
        </SettingRow>
        <SettingRow label="Versi Node.js" description="Runtime terminal.">
          <code className="px-2 py-0.5 rounded bg-white/[0.04] text-[11px] font-mono text-zinc-400">
            20.x LTS
          </code>
        </SettingRow>
        <SettingRow label="Build Timestamp" description="Kapan rilis ini dikompilasi.">
          <code className="px-2 py-0.5 rounded bg-white/[0.04] text-[11px] font-mono text-zinc-400">
            2026-08-13
          </code>
        </SettingRow>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Button variant="outline" size="sm" className="h-16 flex-col gap-1">
          <FileText className="size-4" />
          <span className="text-[10px]">Release Notes</span>
        </Button>
        <Button variant="outline" size="sm" className="h-16 flex-col gap-1">
          <ExternalLink className="size-4" />
          <span className="text-[10px]">Dokumentasi</span>
        </Button>
        <Button variant="outline" size="sm" className="h-16 flex-col gap-1">
          <Globe className="size-4" />
          <span className="text-[10px]">Website</span>
        </Button>
      </div>

      <div className="mt-6 pt-4 border-t border-white/[0.06] text-center">
        <p className="text-[10px] text-zinc-600">
          © 2026 PurpSpace. Semua hak dilindungi.
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   DIALOG ROOT
-------------------------------------------------------------------*/

function SettingsDialog({
  defaultTab = "account",
  onClose,
}: {
  defaultTab?: SettingsTab
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<SettingsTab>(defaultTab)

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopPropagation()
      onClose()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  useEffect(() => {
    const node = dialogRef.current
    if (!node) return

    node.querySelector<HTMLElement>("button:not([disabled])")?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return
      const focusables = Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null)
      if (focusables.length === 0) return
      const firstEl = focusables[0]
      const lastEl = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }
    node.addEventListener("keydown", onKeyDown)
    return () => node.removeEventListener("keydown", onKeyDown)
  }, [tab])

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "account", label: "Akun", icon: User },
    { id: "shortcuts", label: "Pintasan Keyboard", icon: Keyboard },
    { id: "appearance", label: "Tampilan", icon: Palette },
    { id: "privacy", label: "Privasi & Keamanan", icon: Shield },
    { id: "about", label: "Tentang", icon: Info },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-bm-fade-in"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bm-settings-title"
        className="relative w-full max-w-[820px] h-[640px] max-h-[90vh] flex bg-bm-pane border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden animate-bm-dialog-in"
      >
        <aside className="w-56 shrink-0 border-r border-white/[0.06] bg-bm-pane-header/40 flex flex-col">
          <div className="p-4 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-lg bg-gradient-to-br from-purple/20 to-violet/20 border border-purple/30 flex items-center justify-center">
                <span className="text-xs font-black text-purple tracking-tighter">PS</span>
              </div>
              <div>
                <h2
                  id="bm-settings-title"
                  className="text-sm font-bold text-foreground leading-tight"
                >
                  Pengaturan
                </h2>
                <p className="text-[10px] text-zinc-500 leading-tight mt-0.5">
                  PurpSpace Desktop
                </p>
              </div>
            </div>
          </div>

          <nav role="tablist" className="flex-1 p-2 space-y-0.5 overflow-y-auto scrollbar-thin">
            {tabs.map((t) => (
              <TabButton
                key={t.id}
                id={t.id}
                active={tab === t.id}
                icon={t.icon}
                label={t.label}
                onClick={() => setTab(t.id)}
              />
            ))}
          </nav>

          <div className="p-3 border-t border-white/[0.06]">
            <div className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-white/[0.03]">
              <div className="size-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-medium text-zinc-400">
                Tersinkronkan dengan akun
              </span>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col bg-bm-pane">
          <header className="flex items-center justify-between h-12 px-5 border-b border-white/[0.06] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {(() => {
                const current = tabs.find((t) => t.id === tab)!
                const Icon = current.icon
                return (
                  <>
                    <Icon className="size-4 text-purple shrink-0" />
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {current.label}
                    </h3>
                  </>
                )
              })()}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pengaturan"
              className="size-7 rounded-md flex items-center justify-center text-zinc-500 hover:text-foreground hover:bg-white/[0.05] transition-colors shrink-0"
            >
              <X className="size-4" />
            </button>
          </header>

          <div role="tabpanel" className="flex-1 min-h-0 p-5 overflow-hidden">
            {tab === "account" && <AccountTab />}
            {tab === "shortcuts" && <KeyboardShortcutsTab />}
            {tab === "appearance" && <AppearanceTab />}
            {tab === "privacy" && <PrivacyTab />}
            {tab === "about" && <AboutTab />}
          </div>
        </div>
      </div>
    </div>
  )
}
