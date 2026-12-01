// Tiny promise-based IndexedDB wrapper.
// All application data lives here (browser-local); no server involved.
// The open routine is self-healing: an existing database created by an older
// build of the app may sit at the same version number yet lack newer object
// stores (e.g. commsLogs). Whenever a store is missing we transparently reopen
// the database one version higher, which runs onupgradeneeded and creates it -
// no manual reset is ever needed on machines that ran an older build.
import config from './config.js'

export const STORES = [
  'users', 'departments', 'audits', 'findings', 'observations',
  'documents', 'files', 'messages', 'notifications', 'activity',
  'transactions', 'reports', 'templates', 'integrations', 'checklistTemplates',
  'emailOutbox', 'teams', 'loginEvents', 'rolePermissions', 'commsLogs'
]

let dbPromise = null

function openAtVersion(version) {
  return new Promise((resolve, reject) => {
    const req = version === undefined ? indexedDB.open(config.dbName) : indexedDB.open(config.dbName, version)
    let blocked = false
    req.onupgradeneeded = () => {
      if (blocked) { req.transaction.abort(); return }
      const db = req.result
      STORES.forEach((s) => {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' })
      })
    }
    req.onsuccess = () => {
      if (blocked) { req.result.close(); return }
      resolve(req.result)
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => {
      blocked = true
      reject(new Error('Workspace database upgrade is blocked. Close other workspace tabs and retry.'))
    }
  })
}

function openDB() {
  if (dbPromise) return dbPromise
  const pending = (async () => {
    let db
    try {
      db = await openAtVersion(config.dbVersion)
    } catch (error) {
      if (error?.name !== 'VersionError') throw error
      db = await openAtVersion()
    }
    // Other tabs may heal the schema concurrently. Inspect the latest
    // version rather than attempting to downgrade it.
    while (STORES.some(store => !db.objectStoreNames.contains(store))) {
      const nextVersion = db.version + 1
      db.close()
      try {
        db = await openAtVersion(nextVersion)
      } catch (error) {
        if (error?.name !== 'VersionError') throw error
        db = await openAtVersion()
      }
    }
    const release = () => { if (dbPromise === pending) dbPromise = null }
    db.onversionchange = () => { release(); db.close() }
    db.onclose = release
    return db
  })()
  dbPromise = pending
  pending.catch(() => { if (dbPromise === pending) dbPromise = null })
  return pending
}

async function transaction(stores, mode, work) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode)
    let result
    let failure
    t.oncomplete = () => resolve(result instanceof IDBRequest ? result.result : result)
    t.onabort = () => reject(failure || t.error || new Error('Workspace transaction aborted'))
    try {
      result = work(t)
    } catch (error) {
      failure = error
      t.abort()
    }
  })
}

function tx(store, mode, fn) {
  return transaction(store, mode, t => fn(t.objectStore(store)))
}

export const idb = {
  // Count every store and seed in the same exclusive transaction. Concurrent
  // tabs cannot both observe an empty workspace or replace existing records.
  async seedIfEmpty(buildSeed) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORES, 'readwrite')
      let remaining = STORES.length
      let hasRecords = false
      let seeded = false
      let failure
      t.oncomplete = () => resolve(seeded)
      t.onabort = () => reject(failure || t.error || new Error('Workspace seed aborted'))
      const abort = (error) => { failure = error; t.abort() }
      try {
        for (const store of STORES) {
          const request = t.objectStore(store).count()
          request.onsuccess = () => {
            hasRecords ||= request.result > 0
            if (--remaining || hasRecords) return
            try {
              const seed = buildSeed()
              for (const [name, rows] of Object.entries(seed)) {
                for (const row of rows) t.objectStore(name).add(row)
              }
              seeded = true
            } catch (error) { abort(error) }
          }
        }
      } catch (error) { abort(error) }
    })
  },
  snapshot() {
    return transaction(STORES, 'readonly', t =>
      Object.fromEntries(STORES.map(store => [store, t.objectStore(store).getAll()]))
    ).then(requests => Object.fromEntries(STORES.map(store => [store, requests[store].result])))
  },
  getAll(store) {
    return tx(store, 'readonly', (os) => os.getAll())
  },
  get(store, id) {
    return tx(store, 'readonly', (os) => os.get(id)).then((r) => r ?? null)
  },
  put(store, obj) {
    return tx(store, 'readwrite', (os) => os.put(obj)).then(() => obj)
  },
  bulkPut(store, arr) {
    return tx(store, 'readwrite', os => {
      arr.forEach(row => os.put(row))
      return true
    })
  },
  del(store, id) {
    return tx(store, 'readwrite', (os) => os.delete(id)).then(() => true)
  },
  clear(store) {
    return tx(store, 'readwrite', (os) => os.clear()).then(() => true)
  },
  clearAll() {
    return transaction(STORES, 'readwrite', t => {
      STORES.forEach(store => t.objectStore(store).clear())
      return true
    })
  },
  async estimateUsage() {
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate()
        return est
      }
    } catch (e) { /* not supported */ }
    return { usage: null, quota: null }
  }
}

export default idb
