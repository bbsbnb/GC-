# 工程提示词助手 Chrome 扩展 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chrome sidePanel extension for engineering prompt management, search, import/export, and AI optimization via DeepSeek API.

**Architecture:** Manifest V3 extension with a sidepanel HTML page using vanilla JS. Data stored in chrome.storage.local with a localStorage fallback. AI calls go to DeepSeek API via fetch. SheetJS loaded from CDN on demand for Excel import.

**Tech Stack:** Chrome Extension Manifest V3, Vanilla HTML/CSS/JS, chrome.storage.local, chrome.sidePanel API, DeepSeek API (OpenAI-compatible), SheetJS (CDN)

---

### Task 1: Verify existing project structure

**Files:** All files in `C:\Users\Administrator\Documents\提示词插件\`

- [ ] **Read existing files** to understand current state
- [ ] **List gaps** between spec requirements and existing implementation
- [ ] **Check encoding** - ensure UTF-8 for all Chinese text

### Task 2: Fix manifest.json and background.js

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\manifest.json`
- Verify: `C:\Users\Administrator\Documents\提示词插件\background.js`

- [ ] **Ensure manifest.json has correct name, permissions, sidepanel path**
- [ ] **Ensure background.js sets sidePanel behavior on install**

Required manifest fields:
- name: "工程提示词助手"
- manifest_version: 3
- permissions: sidePanel, storage, clipboardWrite, activeTab
- side_panel.default_path: "sidepanel/sidepanel.html"

### Task 3: Build sidepanel HTML

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.html`

- [ ] **Write complete HTML** with:
  - Toolbar: search input, add folder, add prompt, import, settings buttons
  - Settings panel (collapsible): API Key, API URL, model, save
  - Main layout: left folder panel, right prompt card grid
  - Modals: edit prompt (name, folder, tags, content), AI (action select, input, output), variables (dynamic inputs), import (file/paste toggle)
  - Toast notification overlay
  - SheetJS CDN script

### Task 4: Build sidepanel CSS

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.css`

- [ ] **Write complete CSS** with:
  - Toolbar and search bar styling
  - Left folder panel (active state, hover, rename/delete actions)
  - Right card grid (card border, hover, title, tags, preview, action buttons)
  - Modal overlay and modal box
  - Tag badges (#ecf5ff background)
  - Variable badges (#fdf6ec background)
  - Settings panel
  - Import modal (format hint, option toggle)
  - Toast notification
  - Scrollbar styling

### Task 5: Build sidepanel JS - Data Layer

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement data persistence**:
  - chrome.storage.local with localStorage fallback
  - loadData() / saveData() functions
  - genId() for unique IDs
  - DEFAULT_FOLDERS: 结构, 施工, 造价, 材料, 通用
  - DEFAULT_PROMPTS: ~15 engineering prompts with tags and variables

- [ ] **Implement utility functions**:
  - esc() for HTML escaping
  - extractVars() to find {变量} patterns
  - showToast() for notifications
  - copyText() with clipboard API + fallback

### Task 6: Build sidepanel JS - Rendering

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement renderFolders()**:
  - "全部" entry + folder list
  - Active state based on currentFolderId
  - Click to filter prompts
  - Drag and drop reordering
  - Rename/delete action buttons on hover

- [ ] **Implement renderPrompts()**:
  - Filter by current folder + search query
  - Card HTML: title, tags (colored badges), variable badge, folder badge, content preview (80 chars)
  - Action buttons: copy, edit, AI (visible on hover)
  - Empty state display

### Task 7: Build sidepanel JS - CRUD + Search

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement folder CRUD**: newFolder, renameFolder, deleteFolder
- [ ] **Implement prompt CRUD**: openEditModal, saveEdit, delete prompt
- [ ] **Implement full-text search**: search across title, content, tags, real-time input listener

### Task 8: Build sidepanel JS - Copy with Variable Replacement

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement handleCopy()**: detect variables, route to direct copy or variable modal
- [ ] **Implement openVarModal()**: dynamic inputs for each {变量}, replace and copy

### Task 9: Build sidepanel JS - AI Integration

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement openAiModal()**: load initial text, show/hide apply button
- [ ] **Implement runAi()**: read settings, build system/user messages, call DeepSeek API
- [ ] **Implement AI modes**: polish (润色), expand (扩写), simplify (精简), generate (生成)
- [ ] **Implement aiApply**: apply AI result back to current prompt content

### Task 10: Build sidepanel JS - Settings

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement openSettings()**: load saved settings into form
- [ ] **Implement saveSettings()**: persist API Key, URL, model to chrome.storage.local

### Task 11: Build sidepanel JS - Batch Import

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Implement openImportModal()**: populate folder select, set up file/paste toggle
- [ ] **Implement parseImportRow()**: parse title/content/folder/tags from delimited fields
- [ ] **Implement runImport()**: handle CSV (comma with quote escaping), TXT (| or Tab), XLSX (via SheetJS)

### Task 12: Wire up event handlers and verify

**Files:**
- Modify: `C:\Users\Administrator\Documents\提示词插件\sidepanel\sidepanel.js`

- [ ] **Bind all event handlers** in DOMContentLoaded:
  - Search input and clear
  - Folder clicks and drag/drop
  - Add folder, add prompt, import, settings buttons
  - Save settings
  - AI action buttons

- [ ] **Verify complete file**: check all function calls match function definitions
