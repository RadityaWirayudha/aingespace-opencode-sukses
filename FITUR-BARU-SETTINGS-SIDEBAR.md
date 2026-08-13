# Fitur Baru: Settings Dialog & Secondary Sidebar

## ✅ Sudah Selesai Diimplementasi

### 1. Settings Dialog (Tombol Manage/Settings)

Lokasi tombol: **Top bar PurpSpaceSidebar** (icon gear/settings)

**5 Tab Settings:**

#### 🧑 Account Settings
- Info user (nama, email, foto profil)
- Status subscription (Free/Pro/Team)
- Link ke Manage Account & Billing
- Tombol Logout

#### ⌨️ Keyboard Shortcuts
- **Dipindahkan dari dialog terpisah ke dalam Settings**
- Search box untuk filter shortcuts
- 8 kategori: General, Terminal, Editor, Navigation, Window, File, Advanced, Git
- 50+ keyboard shortcuts

#### 🎨 Appearance
- Theme switcher (Light, Dark, System)
- Accent color picker (Purple, Blue, Green, Orange, Pink)
- Terminal font size (10px - 20px)
- Sidebar width (200px - 400px)
- Toggle show hidden files
- Toggle reduced motion

#### 🔒 Privacy & Security
- Toggle telemetry
- Toggle crash reports
- Toggle auto-update
- Toggle clipboard sync
- Local data retention (7-90 hari)
- Tombol clear cache

#### ℹ️ About
- Logo & branding PurpSpace
- Version info (v1.0.0)
- Built with Next.js 16 + Electron
- Link ke Changelog, License, Terms
- Social links (GitHub, Discord, Twitter)

**Keyboard Shortcut:**
- `Cmd/Ctrl + ,` → Buka Settings Dialog

---

### 2. Secondary Sidebar (Toggle dari Top Bar)

Lokasi tombol: **Top bar PurpSpaceSidebar** (icon PanelLeft)

**Behavior:**
- **Saat sidebar CLOSED** (default): Tidak ada yang terlihat, aplikasi full-screen tanpa secondary sidebar
- **Saat sidebar OPEN** (setelah klik toggle): Activity Bar + Panel View muncul

**Tab Bar di Bagian Atas** (hanya muncul saat sidebar open):
- Tab "Explorer" dengan icon folder
- Tab "Source Control" dengan icon Git branch + badge jumlah changes
- Klik tab untuk switch view

**Activity Bar** (hanya muncul saat sidebar open):
- Icon Explorer (Folder)
- Icon Source Control (Git Branch) dengan badge count
- Tombol Collapse di bagian bawah untuk menutup sidebar

**2 View yang Tersedia:**

#### 📁 Explorer View
- File tree dengan folder hierarchy
- File icons berdasarkan extension (TS, React, JSON, CSS, dll)
- Expand/collapse folders dengan animation
- Workspace folder name dengan icon purple
- Action buttons di footer: Refresh, Search, More actions

#### 🌿 Source Control View (Git Panel)
- Git status summary (branch, changes count)
- Ahead/behind indicator dengan badge hijau/kuning
- Commit message input textarea
- Commit button + Sync button
- Staged changes list (collapsible)
- Unstaged changes list (collapsible)
- File diff indicator (M/A/D badge)
- Hover actions per file: Stage/Unstage, Discard
- Stage All button di section header
- Footer: Total files changed + Action buttons

**Keyboard Shortcuts:**
- `Cmd/Ctrl + B` → Toggle Secondary Sidebar
- `Cmd/Ctrl + Shift + E` → Open Explorer view (jika sidebar closed, akan buka sekaligus)
- `Cmd/Ctrl + Shift + G` → Open Source Control view (jika sidebar closed, akan buka sekaligus)

**Fitur Tambahan:**
- Resizable width (drag handle di left edge)
- Width persistent ke localStorage
- Smooth collapse/expand animation
- Activity bar dengan icon Explorer dan Source Control tetap visible (untuk quick indicator)

---

## Cara Pakai

### Membuka Settings:
1. Klik tombol Settings (gear icon) di top bar sidebar kiri
2. Atau tekan `Cmd/Ctrl + ,`
3. Pilih tab yang ingin dikonfigurasi

### Membuka Secondary Sidebar:
1. **Default state**: Sidebar CLOSED, tidak terlihat apa-apa (seperti gambar yang kamu kirim)
2. Klik tombol PanelLeft (icon panel kiri) di top bar sidebar kiri
3. Atau tekan `Cmd/Ctrl + B`
4. **Activity Bar dan Panel View akan muncul** setelah sidebar dibuka
5. **Klik tab di bagian atas** untuk switch antara Explorer dan Source Control
6. Atau klik icon di Activity Bar (tetap ada di samping kiri sebagai indicator)

### Switch View di Secondary Sidebar:
- **Cara 1**: Klik tab "Explorer" atau "Source Control" di bagian atas panel (area yang di-highlight merah di gambar)
- **Cara 2**: Klik icon di Activity Bar (Folder icon atau Git Branch icon)
- **Cara 3**: Keyboard shortcut `Cmd/Ctrl + Shift + E` atau `Cmd/Ctrl + Shift + G` (akan buka sidebar jika closed)

### Menutup Secondary Sidebar:
- **Cara 1**: Klik tombol PanelLeft di top bar lagi
- **Cara 2**: Klik tombol collapse (chevron) di bagian bawah Activity Bar
- **Cara 3**: Tekan `Cmd/Ctrl + B`
- **Result**: Activity Bar dan Panel View akan hilang, aplikasi kembali full-screen

### Preferences Tersimpan Otomatis:
- Semua setting appearance & privacy tersimpan di localStorage
- Secondary sidebar width tersimpan di localStorage
- Perubahan langsung terlihat tanpa perlu reload
- Settings persistent across sessions

---

## Teknologi

- **React + TypeScript** (strict mode, full type safety)
- **Framer Motion** (smooth animations)
- **Lucide Icons** (consistent icon system)
- **localStorage** (client-side persistence)
- **Tailwind CSS** (utility-first styling)

---

## Status Build

✅ **TypeScript check**: 0 errors  
✅ **ESLint check**: 0 warnings  
✅ **Next.js dev server**: Running tanpa error  
✅ **Production build**: Ready

---

## File yang Dibuat/Dimodifikasi

### New:
- `src/components/SettingsDialog.tsx` (1254 lines)
- `src/components/SecondarySidebar.tsx` (813 lines → updated dengan ViewTabBar)

### Modified:
- `src/components/KeyboardShortcutsDialog.tsx` (refactored ke wrapper)
- `src/components/PurpSpaceSidebar.tsx` (added buttons)
- `src/features/workspace/PurpSpaceLayout.tsx` (integration)

---

## Update Terbaru (Tab Switcher + Hidden by Default)

✅ **Menambahkan Tab Bar di bagian atas Secondary Sidebar** seperti gambar yang dikirim:
- Tab "Explorer" dengan icon folder
- Tab "Source Control" dengan icon Git branch
- Badge count untuk Source Control (menampilkan jumlah changes)
- Active state dengan background highlight
- Smooth transition animations
- Bisa diklik untuk switch view

✅ **Menghapus header "EXPLORER" dan "SOURCE CONTROL"** (tidak perlu lagi karena sudah ada tab bar)

✅ **Action buttons dipindahkan ke footer** untuk UI yang lebih clean

✅ **Secondary Sidebar HIDDEN by default** (seperti gambar yang dikirim):
- Saat aplikasi pertama dibuka: **Secondary Sidebar CLOSED**, tidak ada yang terlihat
- Activity Bar (icon Explorer & Source Control) **HANYA muncul** setelah sidebar dibuka
- Tombol toggle di top bar untuk membuka/menutup sidebar
- Behavior persis seperti VS Code: sidebar tersembunyi secara default

---

**Siap dipakai! 🚀**

