// Tiny promise-based IndexedDB wrapper.
// All application data lives here (browser-local); no server involved.
// The open routine is self-healing: an existing database created by an older
// build of the app may sit at the same version number yet lack newer object
// stores (e.g. commsLogs). Whenever a store is missing we transparently reopen
// the database one version higher, which runs onupgradeneeded and creates it -
// no manual reset is ever needed on machines that ran an older build.
import config from './config.js'
import {uid} from './utils.js'
import { WORKSPACE_SCHEMA_REVISION, restoreUser } from './backup.js'

export const STORES = [
  'users', 'departments', 'audits', 'findings', 'observations',
  'documents', 'files', 'messages', 'notifications', 'activity',
  'transactions', 'reports', 'templates', 'integrations', 'checklistTemplates',
  'emailOutbox', 'teams', 'loginEvents', 'rolePermissions', 'commsLogs', 'notices', 'auditees', 'auditTemplates', 'coverageSnapshots', 'annualPlans', 'riskAssessments', 'auditManuals', 'recordRequests', 'committees', 'committeeMeetings', 'returnPeriods', 'departmentReturns', 'returnConsolidations', 'returnDirectives', 'correspondence', 'ruleReferences', 'retentionRecords'
]

export const WORKSPACE_META = 'workspaceMeta'
const SCHEMA_STORES = [...STORES, WORKSPACE_META]
let dbPromise = null

function openAtVersion(version) {
  return new Promise((resolve, reject) => {
    const req = version === undefined ? indexedDB.open(config.dbName) : indexedDB.open(config.dbName, version)
    let blocked = false
    req.onupgradeneeded = () => {
      if (blocked) { req.transaction.abort(); return }
      const db = req.result
      SCHEMA_STORES.forEach((s) => {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' })
      })
      req.transaction.objectStore(WORKSPACE_META).put({id:'schema',revision:WORKSPACE_SCHEMA_REVISION,stores:STORES.slice()})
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
    while (SCHEMA_STORES.some(store => !db.objectStoreNames.contains(store))) {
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
      try { t.abort() } catch { /* transaction already aborted */ }
    }
  })
}

function tx(store, mode, fn) {
  return transaction(store, mode, t => fn(t.objectStore(store)))
}

export const idb = {
  // Count every store and seed in the same exclusive transaction. Concurrent
  // tabs cannot both observe an empty workspace or replace existing records.
  async seedIfEmpty(buildSeed,seedRevision) {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const t = db.transaction(SCHEMA_STORES, 'readwrite')
      let remaining = STORES.length + 1
      let hasRecords = false
      let seeded = false
      let failure
      t.oncomplete = () => resolve(seeded)
      t.onabort = () => reject(failure || t.error || new Error('Workspace seed aborted'))
      const abort = error => { failure = error; try { t.abort() } catch { /* already aborted */ } }
      const checked = () => {
        if (--remaining || hasRecords) return
        try {
          const seed = buildSeed()
          for (const [name, rows] of Object.entries(seed)) for (const row of rows) t.objectStore(name).add(row)
          t.objectStore(WORKSPACE_META).put({ id:'state', status:'initialized',seedRevision })
          seeded = true
        } catch (error) { abort(error) }
      }
      try {
        const state = t.objectStore(WORKSPACE_META).get('state')
        state.onsuccess = () => {
          hasRecords ||= state.result?.status === 'cleared'
          checked()
        }
        for (const name of STORES) {
          const request = t.objectStore(name).count()
          request.onsuccess = () => { hasRecords ||= request.result > 0; checked() }
        }
      } catch (error) { abort(error) }
    })
  },
  // One-time additive migration of a recognized local seed. The state marker
  // and all writes share the same transaction, including across browser tabs.
  async upgradeSeedFixtures(stores,revision,recognize,plan) {
    const db=await openDB(),names=[...new Set(stores)]
    return new Promise((resolve,reject)=>{
      const t=db.transaction([...names,WORKSPACE_META],'readwrite'),rows={}
      let pending=names.length+1, state, upgraded=false, failure
      t.oncomplete=()=>resolve(upgraded)
      t.onabort=()=>reject(failure||t.error||new Error('Workspace seed upgrade aborted'))
      const checked=()=>{if(--pending)return;try{
        if(state?.status!=='initialized'||state.origin==='restored'||state.seedRevision===revision||!recognize(rows))return
        const changes=plan(rows)
        for(const [name,records] of Object.entries(changes))for(const row of records)t.objectStore(name).put(row)
        t.objectStore(WORKSPACE_META).put({...state,seedRevision:revision})
        upgraded=true
      }catch(e){failure=e;try{t.abort()}catch{}}}
      const meta=t.objectStore(WORKSPACE_META).get('state');meta.onsuccess=()=>{state=meta.result;checked()}
      for(const name of names){const os=t.objectStore(name),req=name==='files'?os.getAllKeys():os.getAll();req.onsuccess=()=>{rows[name]=req.result;checked()}}
    })
  },
  // Apply all collections in one transaction. Read current users inside
  // that same transaction so a legacy merge cannot overwrite a newer password.
  async applyBackup(plan, actorId, demoPassword) {
    const db = await openDB()
    return new Promise((resolve,reject) => {
      const t = db.transaction(SCHEMA_STORES,'readwrite')
      let failure
      let requests
      t.oncomplete = () => resolve(Object.fromEntries(STORES.map(name=>[name,requests[name].result])))
      t.onabort = () => reject(failure || t.error || new Error('Restore transaction aborted'))
      const abort = error => { failure = error; try { t.abort() } catch { /* already aborted */ } }
      const users = t.objectStore('users').getAll()
      users.onsuccess = () => {
        try {
          const existing = users.result
          const actor = existing.find(user => user.id === actorId)
          if (!actor || actor.status !== 'Active' || actor.role !== 'admin') {
            if (actorId || existing.length || plan.mode !== 'replace') throw new Error('Only an active administrator can restore an existing workspace.')
          }
          const write = () => {
            try {
              if (plan.mode === 'merge' && plan.rows.users) {
                const incoming = new Map(plan.rows.users.map(user=>[user.id,user]))
                const merged = [...existing.map(user=>incoming.get(user.id)||user),...plan.rows.users.filter(user=>!existing.some(old=>old.id===user.id))]
                if (!merged.some(user=>user.role==='admin' && user.status==='Active')) throw new Error('The import must retain an active administrator.')
              }
              if (plan.mode === 'replace') STORES.forEach(name => t.objectStore(name).clear())
              for (const [name,rows] of Object.entries(plan.rows)) {
                const store = t.objectStore(name)
                for (const row of rows) {
                  const old = plan.mode === 'merge' ? existing.find(user => user.id === row.id) : null
                  store.put(name === 'users' ? restoreUser(row, old, demoPassword) : row)
                }
              }
              if(plan.auditAction&&actor)t.objectStore('activity').put({id:uid('act'),userId:actor.id,userName:actor.name,actorRole:actor.role,appointmentId:null,action:plan.auditAction,entityType:'System',entityId:'backup',details:plan.mode==='replace'?'Replaced workspace; previous local history may have been replaced by backup history.':'Merged metadata; existing files retained.',remarks:'',timestamp:new Date().toISOString(),location:'Local browser',ip:'Not collected'})
              if (plan.mode === 'replace') t.objectStore(WORKSPACE_META).put({id:'state',status:STORES.every(name=>plan.rows[name]?.length===0)?'cleared':'initialized',...(plan.seedRevision?{seedRevision:plan.seedRevision}:{origin:'restored'})})
              requests = Object.fromEntries(STORES.map(name=>[name,t.objectStore(name).getAll()]))
            } catch (error) { abort(error) }
          }
          if (actor) { write(); return }
          // Signed-out local recovery is allowed only if every store is empty.
          let remaining = STORES.length
          let nonempty = false
          for (const name of STORES) {
            const count = t.objectStore(name).count()
            count.onsuccess = () => {
              nonempty ||= count.result > 0
              if (--remaining === 0) {
                if (nonempty) abort(new Error('Sign in as administrator before replacing an existing workspace.'))
                else write()
              }
            }
          }
        } catch (error) { abort(error) }
      }
    })
  },
  async readAuthorizedFile(fileId,authorize){
    const names=['users','departments','audits','documents','rolePermissions','recordRequests','findings','correspondence','ruleReferences','files']
    const requests=await transaction(names,'readonly',t=>Object.fromEntries(names.map(name=>[name,name==='files'?t.objectStore(name).get(fileId):t.objectStore(name).getAll()])))
    const rows=Object.fromEntries(names.map(name=>[name,requests[name].result]))
    const {files,...metadata}=rows
    if(!authorize(metadata))throw Error('File is outside your authorized workspace.')
    return files||null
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
  // Read-modify-write in one transaction. The updater receives the latest row
  // and must return a new row with the same identity.
  async mutate(store, id, updater) {
    const db=await openDB()
    return new Promise((resolve,reject)=>{
      const t=db.transaction(store,'readwrite')
      const os=t.objectStore(store)
      let failure,next
      t.oncomplete=()=>resolve(next)
      t.onabort=()=>reject(failure||t.error||new Error('Record update aborted'))
      const request=os.get(id)
      request.onsuccess=()=>{
        try{
          if(!request.result)throw new Error('This record no longer exists.')
          next=updater(request.result)
          if(!next || next.id!==id)throw new Error('Record identity cannot change.')
          os.put(next)
        }catch(error){failure=error;try{t.abort()}catch{}}
      }
    })
  },
  // Multi-store validation and write in the same exclusive transaction.
  async guardedMutation(store,id,readStores,updater) {
    const db=await openDB(), names=[...new Set([store,...readStores])]
    return new Promise((resolve,reject)=>{
      const t=db.transaction(names,'readwrite'), rows={}
      let pending=names.length,result,error
      t.oncomplete=()=>resolve(result)
      t.onabort=()=>reject(error||t.error||new Error('Guarded update aborted'))
      for(const name of names){
        const req=name==='files'&&store!=='files'?t.objectStore(name).getAllKeys():t.objectStore(name).getAll()
        req.onsuccess=()=>{
          rows[name]=req.result
          if(--pending)return
          try{
            result=updater(rows[store].find(row=>row.id===id)||null,rows,(name,row,operation='put')=>{if(!names.includes(name))throw new Error('Store outside transaction.');if(operation==='delete')t.objectStore(name).delete(row);else t.objectStore(name).put(row)})
            if(result===null)t.objectStore(store).delete(id)
            else {if(result.id!==id)throw new Error('Record identity cannot change.');t.objectStore(store).put(result)}
          }catch(e){error=e;try{t.abort()}catch{}}
        }
      }
    })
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
