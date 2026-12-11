// UI feature flags - small per-browser toggles that only control interface
// visibility (never data or permissions). Stored in localStorage so they
// survive reloads, with pub/sub so React views update live.
import { useSyncExternalStore } from 'react'
import config from './config.js'

const KEY = config.storagePrefix + '_ui_flags'

// Every flag defaults to true so a fresh browser sees the full product.
export const UI_FLAG_DEFAULTS = {
  demoWorkflows: true // Interactive workflow demos in the Project Guide
}

const listeners = new Set()

// The snapshot object is cached per stored JSON string: useSyncExternalStore
// requires a stable identity, or components re-render infinitely.
let cached = null
let cachedRaw = null

function read() {
  let raw = null
  try { raw = localStorage.getItem(KEY) } catch { /* private mode */ }
  if (cached === null || raw !== cachedRaw) {
    let parsed = {}
    try { parsed = JSON.parse(raw || '{}') || {} } catch { parsed = {} }
    cached = { ...UI_FLAG_DEFAULTS, ...parsed }
    cachedRaw = raw
  }
  return cached
}

function emit() {
  listeners.forEach((fn) => fn())
}

export function uiFlag(key) {
  const flags = read()
  return flags[key] !== false
}

export function setUiFlag(key, value) {
  const flags = { ...read(), [key]: !!value }
  try { localStorage.setItem(KEY, JSON.stringify(flags)) } catch { /* private mode: flag applies for this session only */ }
  emit()
}

export function useUiFlags() {
  return useSyncExternalStore(
    (onChange) => { listeners.add(onChange); return () => listeners.delete(onChange) },
    read,
    read
  )
}
