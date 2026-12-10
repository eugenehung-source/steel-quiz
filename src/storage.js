import { exportBackup, parseBackup } from './backup.js'

const HISTORY_KEY = 'steelquiz:v1:history'
const SETTINGS_KEY = 'steelquiz:v1:settings'
const BACKUP_KEY = 'steelquiz:v1:lastBackupAt'
const ONBOARDED_KEY = 'steelquiz:v1:onboarded'

export function loadHistory() {
  let raw
  try { raw = localStorage.getItem(HISTORY_KEY) } catch { return { history: [], corrupted: false } }
  if (raw === null) return { history: [], corrupted: false }
  try {
    return { history: parseBackup(raw), corrupted: false }
  } catch {
    try { localStorage.setItem(`steelquiz:v1:corrupt-${new Date().toISOString()}`, raw) } catch {}
    return { history: [], corrupted: true }
  }
}

export function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, exportBackup(history, new Date()))
    return true
  } catch {
    return false
  }
}

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY))
    if (s && (s.size === 10 || s.size === 20 || s.size === 'all')) return { size: s.size }
  } catch {}
  return { size: 20 }
}

export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ size: s.size })) } catch {}
}

export function isOnboarded() {
  try { return localStorage.getItem(ONBOARDED_KEY) === '1' } catch { return false }
}

export function setOnboarded() {
  try { localStorage.setItem(ONBOARDED_KEY, '1') } catch {}
}

export function getLastBackupAt() {
  try { return localStorage.getItem(BACKUP_KEY) } catch { return null }
}

export function setLastBackupAt(iso) {
  try { localStorage.setItem(BACKUP_KEY, iso) } catch {}
}
