"use client"

import { useState, useCallback, useMemo } from "react"
import { X, FileCode, FileJson, FileText, File } from "lucide-react"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------
   TYPES
-------------------------------------------------------------------*/

export interface EditorTab {
  id: string
  path: string
  name: string
  content: string
  isDirty: boolean
  language?: string
}

interface EditorProps {
  className?: string
}

/* ------------------------------------------------------------------
   HELPERS
-------------------------------------------------------------------*/

function getIconForFile(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase() ?? ""
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    tsx: FileCode,
    ts: FileCode,
    jsx: FileCode,
    js: FileCode,
    json: FileJson,
    md: FileText,
    css: FileText,
    html: FileText,
  }
  return iconMap[ext] || File
}

function getColorForFile(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? ""
  const colorMap: Record<string, string> = {
    tsx: "text-blue-400",
    ts: "text-blue-400",
    jsx: "text-yellow-400",
    js: "text-yellow-400",
    json: "text-orange-400",
    css: "text-pink-400",
    md: "text-zinc-400",
    html: "text-orange-500",
  }
  return colorMap[ext] || "text-zinc-500"
}

/* ------------------------------------------------------------------
   MOCK DATA
-------------------------------------------------------------------*/

const MOCK_TABS: EditorTab[] = [
  {
    id: "1",
    path: "src/app/page.tsx",
    name: "page.tsx",
    content: `import { Suspense } from "react"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-4xl font-bold">Welcome to PurpSpace</h1>
      <p className="mt-4 text-zinc-400">
        Start building your next great project
      </p>
    </div>
  )
}`,
    isDirty: false,
    language: "typescript",
  },
  {
    id: "2",
    path: "src/components/SettingsDialog.tsx",
    name: "SettingsDialog.tsx",
    content: `"use client"

import { useState } from "react"
import { Settings } from "lucide-react"

export function SettingsDialog() {
  const [open, setOpen] = useState(false)
  
  return (
    <div>
      <button onClick={() => setOpen(true)}>
        <Settings />
      </button>
    </div>
  )
}`,
    isDirty: true,
    language: "typescript",
  },
  {
    id: "3",
    path: "package.json",
    name: "package.json",
    content: `{
  "name": "purpspace",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}`,
    isDirty: false,
    language: "json",
  },
]

/* ------------------------------------------------------------------
   EDITOR COMPONENT
-------------------------------------------------------------------*/

export function Editor({ className }: EditorProps) {
  const [tabs, setTabs] = useState<EditorTab[]>(MOCK_TABS)
  const [activeTabId, setActiveTabId] = useState<string>(MOCK_TABS[0]?.id ?? "")

  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === activeTabId),
    [tabs, activeTabId]
  )

  const closeTab = useCallback((tabId: string) => {
    setTabs((prevTabs) => {
      const filtered = prevTabs.filter((t) => t.id !== tabId)
      // If closing active tab, switch to the next one
      if (tabId === activeTabId && filtered.length > 0) {
        setActiveTabId(filtered[filtered.length - 1].id)
      }
      return filtered
    })
  }, [activeTabId])

  const closeOtherTabs = useCallback((keepTabId: string) => {
    setTabs((prevTabs) => prevTabs.filter((t) => t.id === keepTabId))
    setActiveTabId(keepTabId)
  }, [])

  const closeAllTabs = useCallback(() => {
    setTabs([])
    setActiveTabId("")
  }, [])

  const updateContent = useCallback((tabId: string, content: string) => {
    setTabs((prevTabs) =>
      prevTabs.map((tab) =>
        tab.id === tabId ? { ...tab, content, isDirty: true } : tab
      )
    )
  }, [])

  if (tabs.length === 0) {
    return (
      <div className={cn("flex flex-col h-full bg-bm-bg", className)}>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <FileCode className="size-12 text-zinc-600 mx-auto mb-4" />
            <p className="text-[13px] text-zinc-500 font-medium">No file open</p>
            <p className="text-[11px] text-zinc-600 mt-1">
              Open a file from Explorer to start editing
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col h-full bg-bm-bg", className)}>
      {/* Tab Bar */}
      <div className="flex items-stretch h-9 shrink-0 border-b border-white/[0.06] bg-bm-pane-header overflow-x-auto scrollbar-thin">
        {tabs.map((tab) => {
          const Icon = getIconForFile(tab.name)
          const isActive = tab.id === activeTabId
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              onContextMenu={(e) => {
                e.preventDefault()
                // Could show context menu here
              }}
              className={cn(
                "group relative flex items-center gap-2 px-3 h-full border-r border-white/[0.06] transition-colors min-w-[120px] max-w-[200px]",
                isActive
                  ? "bg-bm-bg text-foreground"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]"
              )}
            >
              {isActive && (
                <span className="absolute top-0 left-0 right-0 h-[2px] bg-purple" />
              )}
              <Icon className={cn("size-3.5 shrink-0", getColorForFile(tab.name))} />
              <span className="truncate text-[12px] font-medium flex-1 text-left">
                {tab.name}
              </span>
              {tab.isDirty && (
                <span className="size-1.5 rounded-full bg-purple shrink-0" />
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  closeTab(tab.id)
                }}
                className={cn(
                  "shrink-0 size-4 rounded-sm flex items-center justify-center",
                  "opacity-0 group-hover:opacity-100 transition-opacity",
                  "hover:bg-white/[0.1] text-zinc-500 hover:text-foreground"
                )}
              >
                <X className="size-3" />
              </button>
            </button>
          )
        })}
      </div>

      {/* Editor Content */}
      {activeTab && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* File Path Header */}
          <div className="flex items-center justify-between h-7 px-3 border-b border-white/[0.06] bg-bm-pane-header shrink-0">
            <span className="text-[10px] text-zinc-500 font-mono truncate">
              {activeTab.path}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-600 font-mono">
                {activeTab.language}
              </span>
              {activeTab.isDirty && (
                <span className="text-[10px] text-zinc-500">● Modified</span>
              )}
            </div>
          </div>

          {/* Code Editor Area */}
          <div className="flex-1 min-h-0 overflow-auto">
            <div className="relative">
              {/* Line Numbers */}
              <div className="absolute left-0 top-0 bottom-0 w-12 bg-bm-pane-header border-r border-white/[0.06] select-none">
                {activeTab.content.split("\n").map((_, idx) => (
                  <div
                    key={idx}
                    className="h-[20px] px-2 text-right text-[11px] font-mono text-zinc-600"
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>

              {/* Code Content */}
              <textarea
                value={activeTab.content}
                onChange={(e) => updateContent(activeTab.id, e.target.value)}
                spellCheck={false}
                className={cn(
                  "w-full min-h-full bg-transparent pl-14 pr-4 py-2",
                  "text-[13px] font-mono text-foreground leading-[20px]",
                  "outline-none resize-none",
                  "whitespace-pre",
                  "caret-purple"
                )}
                style={{
                  fontFamily: "JetBrains Mono, Consolas, Monaco, monospace",
                  tabSize: 2,
                }}
              />
            </div>
          </div>

          {/* Status Bar */}
          <div className="flex items-center justify-between h-6 px-3 border-t border-white/[0.06] bg-bm-pane-header shrink-0">
            <div className="flex items-center gap-4">
              <span className="text-[10px] text-zinc-500 font-mono">
                Ln {activeTab.content.split("\n").length}, Col 1
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                UTF-8
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => closeOtherTabs(activeTab.id)}
                className="text-[10px] text-zinc-500 hover:text-foreground transition-colors"
              >
                Close Others
              </button>
              <button
                type="button"
                onClick={closeAllTabs}
                className="text-[10px] text-zinc-500 hover:text-foreground transition-colors"
              >
                Close All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
