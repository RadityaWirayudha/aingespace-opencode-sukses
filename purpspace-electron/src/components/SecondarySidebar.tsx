"use client"

import { useState, useMemo, useCallback, useRef } from "react"
import {
  Folder,
  FolderOpen,
  File,
  ChevronRight,
  ChevronDown,
  GitBranch,
  GitCommit,
  Plus,
  RefreshCw,
  Search,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  FileDiff,
  Undo2,
  FileCode,
  FileJson,
  FileText,
  Folder as FolderIcon,
  Files,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { mockFileTree } from "@/features/explorer/file-tree-data"
import type { FileNode } from "@/types"

export type SecondaryView = "explorer" | "source-control"

/* ------------------------------------------------------------------
   CONSTANTS
-------------------------------------------------------------------*/

const ACTIVITY_BAR_WIDTH = 48
const VIEW_MIN_WIDTH = 220
const VIEW_MAX_WIDTH = 520
const VIEW_DEFAULT_WIDTH = 280
const WIDTH_KEY = "purpspace:secondary-width"

/* ------------------------------------------------------------------
   SHARED HELPERS
-------------------------------------------------------------------*/

function ActivityIconButton({
  icon: Icon,
  label,
  active,
  onClick,
  badge,
  shortcut,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  active?: boolean
  onClick: () => void
  badge?: number | string
  shortcut?: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={label}
            onClick={onClick}
            className={cn(
              "relative flex items-center justify-center w-full h-12 transition-colors",
              "hover:text-foreground",
              active
                ? "text-foreground"
                : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            {active && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 rounded-r-full bg-purple" />
            )}
            <Icon className={cn("size-5", active && "text-purple")} />
            {badge !== undefined && (
              <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-purple text-[9px] font-bold text-white flex items-center justify-center">
                {badge}
              </span>
            )}
          </button>
        }
      >
        <TooltipContent side="left" className="text-[10px] font-mono">
          <span>{label}</span>
          {shortcut && (
            <span className="text-zinc-500 tracking-wide ml-2">{shortcut}</span>
          )}
        </TooltipContent>
      </TooltipTrigger>
    </Tooltip>
  )
}

function ViewTabBar({
  activeView,
  onChangeView,
  totalChanges,
}: {
  activeView: SecondaryView
  onChangeView: (v: SecondaryView) => void
  totalChanges?: number
}) {
  return (
    <div className="flex items-center h-9 px-1 border-b border-white/[0.06] shrink-0 bg-bm-bg/50">
      <button
        type="button"
        role="tab"
        aria-selected={activeView === "explorer"}
        onClick={() => onChangeView("explorer")}
        className={cn(
          "flex items-center gap-1.5 h-7 px-3 rounded-md text-[11.5px] font-medium transition-colors",
          activeView === "explorer"
            ? "bg-bm-pane text-foreground shadow-sm"
            : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]"
        )}
      >
        <Files className="size-3.5" />
        <span>Explorer</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeView === "source-control"}
        onClick={() => onChangeView("source-control")}
        className={cn(
          "relative flex items-center gap-1.5 h-7 px-3 rounded-md text-[11.5px] font-medium transition-colors",
          activeView === "source-control"
            ? "bg-bm-pane text-foreground shadow-sm"
            : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]"
        )}
      >
        <GitBranch className="size-3.5" />
        <span>Source Control</span>
        {totalChanges !== undefined && totalChanges > 0 && (
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-purple text-[9px] font-bold text-white flex items-center justify-center">
            {totalChanges}
          </span>
        )}
      </button>
    </div>
  )
}

function ViewActionButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick?: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className="inline-flex items-center justify-center size-6 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.05] transition-colors"
          />
        }
      >
        <Icon className="size-3.5" />
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-[10px] font-mono">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/* ------------------------------------------------------------------
   EXPLORER VIEW
-------------------------------------------------------------------*/

function ExtensionIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  const map: Record<string, { color: string; icon: React.ComponentType<{ className?: string }> }> = {
    tsx: { color: "#60a5fa", icon: FileCode },
    ts: { color: "#60a5fa", icon: FileCode },
    jsx: { color: "#eab308", icon: FileCode },
    js: { color: "#eab308", icon: FileCode },
    json: { color: "#f59e0b", icon: FileJson },
    css: { color: "#ec4899", icon: FileText },
    md: { color: "#a1a1aa", icon: FileText },
    html: { color: "#f97316", icon: FileText },
    sql: { color: "#22c55e", icon: FileText },
  }
  const entry = map[ext] ?? { color: "#71717a", icon: File }
  const Icon = entry.icon
  return <Icon className={cn("size-4", entry.color ? `text-[${entry.color}]` : "text-zinc-500")} />
}

function ExplorerNode({
  node,
  depth = 0,
}: {
  node: FileNode
  depth?: number
}) {
  const [isOpen, setIsOpen] = useState(depth < 2)
  const isDir = node.type === "directory"
  const children = useMemo(() => {
    if (!node.children) return []
    return [...node.children].sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name)
      return a.type === "directory" ? -1 : 1
    })
  }, [node.children])

  return (
    <div>
      <button
        type="button"
        onClick={() => isDir && setIsOpen(!isOpen)}
        aria-expanded={isDir ? isOpen : undefined}
        title={node.name}
        className={cn(
          "flex items-center gap-1 w-full py-[3px] pr-2 text-[12px] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03] rounded-sm transition-colors group",
          !isDir && "cursor-default hover:bg-white/[0.02]"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {isDir ? (
          <span className="w-4 shrink-0 flex items-center justify-center">
            {isOpen ? (
              <ChevronDown className="size-3 text-zinc-500 group-hover:text-zinc-400 transition-colors" />
            ) : (
              <ChevronRight className="size-3 text-zinc-500 group-hover:text-zinc-400 transition-colors" />
            )}
          </span>
        ) : (
          <span className="w-4 shrink-0" />
        )}
        {isDir ? (
          isOpen ? (
            <FolderOpen className="size-4 text-purple/70 shrink-0" />
          ) : (
            <Folder className="size-4 text-purple/50 shrink-0" />
          )
        ) : (
          <ExtensionIcon name={node.name} />
        )}
        <span className="truncate leading-none pt-px">{node.name}</span>
      </button>

      {isDir && isOpen && children.length > 0 && (
        <div>
          {children.map((child) => (
            <ExplorerNode key={child.path} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

function ExplorerOutline({
  workspaceName,
  roots,
}: {
  workspaceName: string
  roots: FileNode[]
}) {
  const [workspaceOpen, setWorkspaceOpen] = useState(true)

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin py-1">
        <div>
          <button
            type="button"
            onClick={() => setWorkspaceOpen(!workspaceOpen)}
            aria-expanded={workspaceOpen}
            className="flex items-center gap-1 w-full py-1.5 px-2 text-[12px] font-semibold text-zinc-300 hover:bg-white/[0.03] transition-colors"
          >
            {workspaceOpen ? (
              <ChevronDown className="size-3.5 text-zinc-500" />
            ) : (
              <ChevronRight className="size-3.5 text-zinc-500" />
            )}
            <FolderIcon className="size-3.5 text-purple shrink-0" />
            <span className="truncate">{workspaceName}</span>
          </button>

          {workspaceOpen &&
            roots.map((node) => (
              <ExplorerNode key={node.path} node={node} depth={1} />
            ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-1 px-2 py-1.5 border-t border-white/[0.06] shrink-0">
        <ViewActionButton
          icon={RefreshCw}
          label="Refresh file tree"
        />
        <ViewActionButton icon={Search} label="Search files" />
        <ViewActionButton icon={MoreHorizontal} label="More actions" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   SOURCE CONTROL VIEW
-------------------------------------------------------------------*/

interface ChangeItem {
  path: string
  status: "modified" | "added" | "deleted" | "renamed"
  staged?: boolean
}

const MOCK_CHANGES: ChangeItem[] = [
  { path: "src/app/page.tsx", status: "modified", staged: true },
  { path: "src/components/SettingsDialog.tsx", status: "added", staged: true },
  { path: "src/components/SecondarySidebar.tsx", status: "added", staged: true },
  { path: "src/components/PurpSpaceSidebar.tsx", status: "modified" },
  { path: "src/app/globals.css", status: "modified" },
  { path: "src/features/terminal/keybindings.ts", status: "renamed" },
  { path: "docs/old-guide.md", status: "deleted" },
]

function statusBadge(status: ChangeItem["status"]) {
  switch (status) {
    case "modified":
      return { label: "M", cls: "text-yellow-500 bg-yellow-500/10 border-yellow-500/30" }
    case "added":
      return { label: "A", cls: "text-green-500 bg-green-500/10 border-green-500/30" }
    case "deleted":
      return { label: "D", cls: "text-red-500 bg-red-500/10 border-red-500/30" }
    case "renamed":
      return { label: "R", cls: "text-blue-500 bg-blue-500/10 border-blue-500/30" }
  }
}

function ChangeRow({
  item,
  onToggleStage,
  onRevert,
}: {
  item: ChangeItem
  onToggleStage: () => void
  onRevert: () => void
}) {
  const badge = statusBadge(item.status)
  const parts = item.path.split("/")
  const name = parts.pop()!
  const dir = parts.join("/")

  return (
    <div
      className={cn(
        "group flex items-center gap-2 py-[5px] px-2 text-[12px]",
        "hover:bg-white/[0.04] transition-colors"
      )}
    >
      <span
        className={cn(
          "shrink-0 size-4 rounded-sm border flex items-center justify-center text-[9px] font-bold",
          badge.cls
        )}
      >
        {badge.label}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-zinc-300 font-medium">{name}</span>
          {dir && (
            <span className="truncate text-[10px] text-zinc-500">
              /{dir}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label={item.staged ? "Unstage change" : "Stage change"}
                onClick={onToggleStage}
                className="inline-flex items-center justify-center size-5 rounded text-zinc-500 hover:text-foreground hover:bg-white/[0.06] transition-colors"
              />
            }
          >
            <Plus className="size-3" />
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-[10px] font-mono">
            {item.staged ? "Unstage" : "Stage"}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label="Discard changes"
                onClick={onRevert}
                className="inline-flex items-center justify-center size-5 rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              />
            }
          >
            <Undo2 className="size-3" />
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-[10px] font-mono">
            Discard
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}

function ChangesSection({
  title,
  items,
  emptyText,
  onToggleStage,
  onRevert,
  onStageAll,
}: {
  title: string
  items: ChangeItem[]
  emptyText: string
  onToggleStage: (path: string) => void
  onRevert: (path: string) => void
  onStageAll?: () => void
}) {
  const [open, setOpen] = useState(true)

  return (
    <div className="border-t border-white/[0.04] first:border-t-0">
      <div className="flex items-center gap-1 px-2 h-7 group/section">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          {open ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronRight className="size-3" />
          )}
          <span>{title}</span>
          <span className="text-zinc-600">({items.length})</span>
        </button>
        {onStageAll && items.length > 0 && (
          <div className="ml-auto flex items-center gap-0.5 opacity-0 group-hover/section:opacity-100 transition-opacity">
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Stage all changes"
                    onClick={onStageAll}
                    className="inline-flex items-center justify-center size-5 rounded text-zinc-500 hover:text-green-400 hover:bg-green-500/10 transition-colors"
                  />
                }
              >
                <Plus className="size-3" />
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-[10px] font-mono">
                Stage all
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>

      {open && (
        <div className="pb-1">
          {items.length === 0 ? (
            <div className="px-3 py-2 text-[11px] text-zinc-600 italic">
              {emptyText}
            </div>
          ) : (
            items.map((item) => (
              <ChangeRow
                key={item.path}
                item={item}
                onToggleStage={() => onToggleStage(item.path)}
                onRevert={() => onRevert(item.path)}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

function SourceControlView({
  branchName = "main",
  ahead = 2,
  behind = 0,
}: {
  branchName?: string
  ahead?: number
  behind?: number
}) {
  const [commitMsg, setCommitMsg] = useState("")
  const [changes, setChanges] = useState<ChangeItem[]>(MOCK_CHANGES)

  const staged = useMemo(() => changes.filter((c) => c.staged), [changes])
  const unstaged = useMemo(() => changes.filter((c) => !c.staged), [changes])
  const totalChanges = changes.length

  const toggleStage = useCallback((path: string) => {
    setChanges((prev) =>
      prev.map((c) => (c.path === path ? { ...c, staged: !c.staged } : c))
    )
  }, [])

  const stageAll = useCallback(() => {
    setChanges((prev) => prev.map((c) => ({ ...c, staged: true })))
  }, [])

  const revert = useCallback((path: string) => {
    setChanges((prev) => prev.filter((c) => c.path !== path))
  }, [])

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 space-y-3 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <GitBranch className="size-3.5 text-purple" />
          <span className="font-mono font-medium text-zinc-300">{branchName}</span>
          {ahead > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/20 font-mono text-[10px]">
              <ArrowUp className="size-3" />
              {ahead}
            </span>
          )}
          {behind > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 font-mono text-[10px]">
              <ArrowDown className="size-3" />
              {behind}
            </span>
          )}
        </div>

        <div className="relative">
          <textarea
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            placeholder={`Message (Ctrl+Enter to commit${staged.length === 0 ? " — stage changes first" : ""})`}
            rows={3}
            disabled={staged.length === 0}
            className="w-full px-2.5 py-2 rounded-md bg-white/[0.03] border border-white/[0.06] text-[12px] text-foreground placeholder:text-zinc-600 outline-none resize-none focus:border-purple/40 focus:bg-white/[0.05] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {staged.length > 0 && (
            <span className="absolute right-2 bottom-2 text-[9px] font-mono text-zinc-600">
              {staged.length} staged
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={staged.length === 0 || !commitMsg.trim()}
            className="flex-1 h-7 inline-flex items-center justify-center gap-1.5 rounded-md bg-purple/90 hover:bg-purple disabled:bg-white/[0.04] disabled:text-zinc-600 text-white text-[12px] font-semibold transition-colors disabled:cursor-not-allowed"
          >
            <GitCommit className="size-3.5" />
            Commit
          </button>
          <button
            type="button"
            aria-label="Sync changes"
            className="size-7 inline-flex items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:text-foreground hover:bg-white/[0.06] transition-colors"
          >
            <RefreshCw className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin">
        <ChangesSection
          title="Staged Changes"
          items={staged}
          emptyText="No staged changes"
          onToggleStage={toggleStage}
          onRevert={revert}
        />
        <ChangesSection
          title="Changes"
          items={unstaged}
          emptyText="No changes detected"
          onToggleStage={toggleStage}
          onRevert={revert}
          onStageAll={stageAll}
        />
      </div>

      <div className="flex items-center justify-between px-3 py-2 border-t border-white/[0.06] shrink-0">
        <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500">
          <FileDiff className="size-3" />
          <span className="font-mono">{totalChanges} file{totalChanges === 1 ? "" : "s"} changed</span>
        </span>
        <div className="flex items-center gap-1">
          <ViewActionButton icon={RefreshCw} label="Refresh git status" />
          <ViewActionButton icon={MoreHorizontal} label="More actions" />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------
   SECONDARY SIDEBAR ROOT
-------------------------------------------------------------------*/

export interface SecondarySidebarProps {
  workspaceName?: string
  open: boolean
  onToggleOpen: () => void
  className?: string
}

export function SecondarySidebar({
  workspaceName = "PurpSpace Project",
  open,
  onToggleOpen,
  className,
}: SecondarySidebarProps) {
  const [view, setView] = useState<SecondaryView>("explorer")
  const [widthOverride, setWidthOverride] = useState<number | null>(null)
  const [resizing, setResizing] = useState(false)
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null)

  const readWidth = () => {
    try {
      const raw = localStorage.getItem(WIDTH_KEY)
      if (raw) {
        const n = Number(raw)
        if (Number.isFinite(n) && n > 0) {
          return Math.min(VIEW_MAX_WIDTH, Math.max(VIEW_MIN_WIDTH, n))
        }
      }
    } catch {}
    return VIEW_DEFAULT_WIDTH
  }

  const [storedWidth, setStoredWidth] = useState<number>(() =>
    typeof window !== "undefined" ? readWidth() : VIEW_DEFAULT_WIDTH
  )

  const width = widthOverride ?? storedWidth

  const writeWidth = useCallback((w: number) => {
    const clamped = Math.min(VIEW_MAX_WIDTH, Math.max(VIEW_MIN_WIDTH, w))
    setWidthOverride(clamped)
    setStoredWidth(clamped)
    try {
      localStorage.setItem(WIDTH_KEY, String(clamped))
    } catch {}
  }, [])

  const startResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return
      e.preventDefault()
      resizeRef.current = { startX: e.clientX, startWidth: width }
      setResizing(true)
      const prevSelect = document.body.style.userSelect
      const prevCursor = document.body.style.cursor
      document.body.style.userSelect = "none"
      document.body.style.cursor = "col-resize"

      const onMove = (ev: PointerEvent) => {
        if (!resizeRef.current) return
        const delta = resizeRef.current.startX - ev.clientX
        writeWidth(resizeRef.current.startWidth + delta)
      }
      const onUp = () => {
        resizeRef.current = null
        setResizing(false)
        document.body.style.userSelect = prevSelect
        document.body.style.cursor = prevCursor
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("pointerup", onUp)
        window.removeEventListener("pointercancel", onUp)
      }
      window.addEventListener("pointermove", onMove)
      window.addEventListener("pointerup", onUp)
      window.addEventListener("pointercancel", onUp)
    },
    [width, writeWidth]
  )

  const explorerRoots = useMemo(() => {
    return [...mockFileTree].sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name)
      return a.type === "directory" ? -1 : 1
    })
  }, [])

  const totalChanges = MOCK_CHANGES.length

  // Jika sidebar closed, tidak render apa-apa
  if (!open) {
    return null
  }

  return (
    <TooltipProvider delay={400} closeDelay={0}>
      <div
        data-resizing={resizing ? "1" : "0"}
        className={cn(
          "relative flex items-stretch h-full shrink-0",
          className
        )}
      >
        {/* Activity Bar — only visible when sidebar is open */}
        <div
          role="tablist"
          aria-label="Secondary sidebar views"
          className="flex flex-col items-center shrink-0 border-l border-white/[0.06] bg-bm-bg"
          style={{ width: ACTIVITY_BAR_WIDTH }}
        >
          <div className="flex-1 flex flex-col items-center">
            <ActivityIconButton
              icon={Files}
              label="Explorer"
              active={view === "explorer"}
              onClick={() => setView("explorer")}
              shortcut="Ctrl+Shift+E"
            />
            <ActivityIconButton
              icon={GitBranch}
              label="Source Control"
              active={view === "source-control"}
              onClick={() => setView("source-control")}
              badge={totalChanges > 0 ? totalChanges : undefined}
              shortcut="Ctrl+Shift+G"
            />
          </div>

          <div className="flex flex-col items-center">
            <button
              type="button"
              aria-pressed={open}
              aria-label="Hide secondary side bar"
              onClick={onToggleOpen}
              className={cn(
                "relative flex items-center justify-center w-full h-12 transition-colors",
                "text-zinc-500 hover:text-zinc-300",
                "text-foreground bg-white/[0.03]"
              )}
            >
              <ChevronDown
                className="size-5 rotate-90"
                strokeWidth={1.8}
              />
            </button>
          </div>
        </div>

        {/* View Panel */}
        {/* View Panel */}
        <div
          role="tabpanel"
          aria-label={
            view === "explorer" ? "Explorer view" : "Source Control view"
          }
          className="flex flex-col h-full bg-[#09090b] border-l border-white/[0.06] shrink-0 overflow-hidden"
          style={{ width }}
        >
          {/* Tab Bar untuk switch antara Explorer dan Source Control */}
          <ViewTabBar
            activeView={view}
            onChangeView={setView}
            totalChanges={totalChanges}
          />

          {/* Content area */}
          {view === "explorer" && (
            <ExplorerOutline
              workspaceName={workspaceName}
              roots={explorerRoots}
            />
          )}
          {view === "source-control" && <SourceControlView />}
        </div>

        {/* Resize Handle */}
        <div
          onPointerDown={startResize}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize secondary sidebar"
          className={cn(
            "absolute top-0 bottom-0 -left-px w-1.5 z-10",
            "cursor-col-resize",
            "hover:bg-purple/40",
            resizing && "bg-purple/40",
            "transition-colors duration-100"
          )}
        />
      </div>
    </TooltipProvider>
  )
}
