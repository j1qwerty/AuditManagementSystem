import {buildDemoScenarios,planScenarioAdditions,DEMO_SCENARIO_STORES} from '../lib/demoScenarios.js'
import {officialAutoEligibility} from '../lib/officialCommunicationRules.js'
import {committeeProjection,currentCommitteeMember} from '../lib/committeeRules.js'
import {publicUser,fileVisible} from '../lib/audienceRules.js'
import {messageParticipant} from '../lib/scopeRules.js'
import {liveCommandActor,commandNotifications} from '../lib/commandRules.js'
import {resolveActor,changeAppointments,indiaDay} from '../lib/appointmentRules.js'
import { prepareTransactionFeed } from '../lib/transactionFeed.js'
import { requireAction } from '../lib/planningRules.js'
// Application data context.
// - Loads every IndexedDB store into React state
// - Seeds workspace data on first run (configurable via .env)
// - Every mutation persists to IndexedDB and is logged to the activity trail,
//   so no action in the app goes untracked.
// - BroadcastChannel keeps multiple tabs in sync (open two tabs as two users
//   and watch messages / comments / notifications update live).
import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from 'react'
import idb, { STORES } from '../lib/db'
import { buildWorkspaceBackup, parseWorkspaceBackup } from '../lib/backup'
import ls from '../lib/storage'
import config from '../lib/config'
import {visibleWorkspace,mergeReader,SCOPED_STORES,scopedStores,guardScopeWrite} from '../lib/scopeRules'
import {validateAttachment} from '../lib/documentRules'
import { prepareNotice, deliverNotice, cancelNotice, noticeVisible, editNotice, acknowledgeNotice } from '../lib/noticeRules'
import {buildUPDemoDirectory,planUPDemoAdditions} from '../lib/upDemoDirectory'
import { buildAllSeedData } from '../lib/seed'
import { uid, todayISO, stableIp, fmtDate } from '../lib/utils'
import { canAction, validatePermissionEdit } from '../lib/permissions'
import { autoEligibility,prepareDispatch,notificationAllowed } from '../lib/communicationRules'
import { useAuth } from './AuthContext'

const SEED_VERSION = '8' // records the demo seed used on a new workspace
const DATA_STORES = [
  'users', 'departments', 'audits', 'findings', 'observations', 'documents', 'messages',
  'notifications', 'activity', 'transactions', 'reports', 'templates', 'integrations',
  'emailOutbox', 'teams', 'loginEvents', 'rolePermissions', 'checklistTemplates', 'commsLogs', 'notices', 'auditees', 'coverageSnapshots', 'annualPlans', 'riskAssessments', 'auditManuals', 'recordRequests', 'committees', 'committeeMeetings', 'returnPeriods', 'departmentReturns', 'returnConsolidations', 'returnDirectives', 'correspondence', 'ruleReferences', 'retentionRecords'
]

const emptyData = Object.fromEntries(DATA_STORES.map((s) => [s, []]))
const DataContext = createContext(null)

export function DataProvider({ children }) {
  const { session, invalidateSession } = useAuth()
  const [data, setData] = useState(emptyData)
  const [ready, setReady] = useState(false)
  const [workspaceEmpty, setWorkspaceEmpty] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [toasts, setToasts] = useState([])
  const channelRef = useRef(null)

  const toast = useCallback((message, type = 'success') => {
    const id = uid('toast')
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  // ---------------- boot: seed + load ----------------
  // A missing marker is not proof that the workspace is empty. Check all
  // stores and initialize them atomically; only an explicit reset may clear
  // existing data. Read failures are errors, not empty collections.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        if (config.seedDemoData && await idb.seedIfEmpty(buildAllSeedData)) {
          ls.set('seeded_version', SEED_VERSION)
          ls.set('seed_integrity', SEED_VERSION)
        }
        const loaded = await idb.snapshot()
        if (!cancelled) {
          setData(Object.fromEntries(DATA_STORES.map(store => [store,loaded[store]])))
          setWorkspaceEmpty(STORES.every(store => loaded[store].length === 0))
          setLoadError(false)
          setReady(true)
        }
      } catch (e) {
        console.error('Failed to initialise local database', e)
        if (!cancelled) {
          setLoadError(true)
          toast('Could not load the local workspace. Reload to retry; your saved data has not been cleared.', 'error')
          setReady(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [toast])

  // ---------------- cross-tab live sync ----------------
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(config.syncChannel)
    channelRef.current = ch
    ch.onmessage = async (ev) => {
      const { store } = ev.data || {}
      if (store === '__replaced__') invalidateSession('Workspace changed. Please sign in again.')
      try {
        if (store === '__all__' || store === '__replaced__') {
          const loaded = await idb.snapshot()
          setData(Object.fromEntries(DATA_STORES.map(name => [name,loaded[name]])))
          setWorkspaceEmpty(STORES.every(name=>loaded[name].length===0))
          setLoadError(false)
        } else if (DATA_STORES.includes(store)) {
          const rows = await idb.getAll(store)
          setData((d) => ({ ...d, [store]: rows }))
          if(rows.length) setWorkspaceEmpty(false)
        }
      } catch {
        setLoadError(true)
        toast('Could not refresh workspace changes. Reload to retry.', 'error')
      }
    }
    return () => {
      ch.close()
      channelRef.current = null
    }
  }, [invalidateSession, toast])

  const broadcast = useCallback((store) => {
    try {
      if (channelRef.current) channelRef.current.postMessage({ store })
    } catch (e) { /* ignore */ }
  }, [])

  // ---------------- current user ----------------
  const [permissionClock,setPermissionClock]=useState(indiaDay)
  useEffect(()=>{const timer=setInterval(()=>setPermissionClock(indiaDay()),1000);return()=>clearInterval(timer)},[])
  const rawUser=data.users.find(u=>u.id===session?.userId&&u.status==='Active')||null
  const currentUser=useMemo(()=>publicUser(resolveActor(rawUser)),[rawUser,permissionClock])

  // users get a resolved deptName for pickers/filters
  const usersNamed = useMemo(
    () => data.users.map((u) => ({ ...publicUser(u), deptName: (data.departments.find((d) => d.id === u.departmentId) || {}).name || null })),
    [data.users, data.departments]
  )

  // ---------------- editable permissions (RBAC) ----------------
  const can = useCallback(
    action => canAction(currentUser, action, data.rolePermissions),
    [currentUser, data.rolePermissions]
  )

  // ---------------- activity trail ----------------
  const logActivity = useCallback(
    async (action, entityType, entityId, details, remarks) => {
      const entry = {
        id: uid('act'),
        userId: currentUser ? currentUser.id : 'system',
        userName: currentUser ? currentUser.name : 'System',
        action,
        entityType,
        entityId,
        details: details || '',
        remarks: remarks || '',
        timestamp: todayISO(),
        location: 'Lucknow',
        ip: stableIp((currentUser ? currentUser.id : 'sys') + '|' + new Date().toDateString())
      }
      await idb.put('activity', entry)
      setData((d) => ({ ...d, activity: [entry, ...d.activity] }))
      broadcast('activity')
      return entry
    },
    [currentUser, broadcast]
  )

  // ---------------- generic CRUD ----------------
  const scopedWrite=useCallback((store,id,readStores,updater)=>idb.guardedMutation(store,id,scopedStores(store,readStores),(old,rows,write)=>{
    guardScopeWrite(rows,currentUser,store,old,null)
    const next=updater(old,rows,write)
    guardScopeWrite(rows,currentUser,store,null,next)
    return next
  }),[currentUser])
  const save = useCallback(
    async (store, obj, opts = {}) => {
      throw Error('Use an authorized record command instead of generic save.')
      setData((d) => {
        const exists = d[store].some((x) => x.id === obj.id)
        return { ...d, [store]: exists ? d[store].map((x) => (x.id === obj.id ? obj : x)) : [obj, ...d[store]] }
      })
      broadcast(store)
      if (opts.log !== false && opts.logAction) {
        await logActivity(opts.logAction, store, obj.id, opts.logDetail || '', opts.logRemarks)
      }
      return obj
    },
    [broadcast, logActivity,scopedWrite]
  )

  const updateRecord = useCallback(async (store,id,updater,opts={})=>{
    if(store!=='messages')throw Error('Use an authorized record command instead of generic update.')
    const obj=await idb.guardedMutation(store,id,['users'],(old,rows)=>{liveCommandActor(rows,currentUser);if(!old||!messageParticipant(currentUser.id,old))throw Error('Conversation unavailable.');const next=updater(old);if(JSON.stringify({...old,readBy:[]})!==JSON.stringify({...next,readBy:[]}))throw Error('Only the read receipt may be updated.');return next})
    setData(d=>({...d,[store]:d[store].some(row=>row.id===id)?d[store].map(row=>row.id===id?obj:row):[obj,...d[store]]}))
    broadcast(store)
    if(opts.log!==false&&opts.logAction)await logActivity(opts.logAction,store,id,opts.logDetail||'',opts.logRemarks)
    return obj
  },[broadcast,logActivity,scopedWrite,currentUser])

  // A guarded command commits its record, activity and notification outbox in one
  // IndexedDB transaction. A failed validation aborts every write, including blobs.
  const guardedRecord=useCallback(async(store,id,readStores,updater,opts={})=>{
    const stores=[...new Set([...readStores,'users','rolePermissions',...(opts.logAction?['activity']:[]),...(opts.notifications?['notifications','audits','departments']:[])])]
    const obj=await scopedWrite(store,id,stores,(old,rows,write)=>{
      const actor=liveCommandActor(rows,currentUser,opts.actions||[])
      const next=updater(old,rows,write,actor)
      const now=todayISO()
      if(opts.logAction)write('activity',{id:uid('act'),userId:actor.id,userName:actor.name,action:opts.logAction,entityType:store,entityId:id,details:opts.logDetail||'',remarks:opts.logRemarks||'',timestamp:now,location:'Local browser',ip:'Not collected'})
      if(opts.notifications){
        const specs=opts.notifications(next,old,rows,actor)
        commandNotifications(specs,rows,actor,next||old,uid,now).forEach(n=>write('notifications',n))
      }
      return next
    })
    const refresh=[...new Set([store,...(opts.logAction?['activity']:[]),...(opts.notifications?['notifications']:[]),...(opts.refreshStores||[])])]
    // Refresh committed stores rather than merging an outdated in-memory snapshot.
    const values=await Promise.all(refresh.map(name=>idb.getAll(name)))
    setData(d=>({...d,...Object.fromEntries(refresh.map((name,i)=>{
      const fresh=values[i], byId=new Map(fresh.map(row=>[row.id,row])), prior=new Set(d[name].map(row=>row.id))
      // Keep the established newest-first UI order, while incorporating all committed rows.
      return [name,[...fresh.filter(row=>!prior.has(row.id)),...d[name].filter(row=>byId.has(row.id)).map(row=>byId.get(row.id))]]
    }))}))
    refresh.forEach(broadcast)
    return obj
  },[broadcast,scopedWrite,currentUser])

  const setRolePermissions = useCallback(async (role, actions, expectedActions) => {
    const record = data.rolePermissions.find(p => p.role === role)
    const id = record?.id || 'perm_' + role
    await guardedRecord('rolePermissions', id, ['users'], (old, rows) => {
      const matching = rows.rolePermissions.filter(p => p.role === role)
      if (matching.length > 1 || matching.some(p => p.id !== id) || (old && old.role !== role)) throw new Error('Permission records changed. Reload to retry.')
      const validated = validatePermissionEdit(rows, currentUser?.id, role, actions, expectedActions)
      return { ...(old || {}), id, role, actions: validated }
    }, {logAction:'Changed role permissions', logDetail:role})
  }, [data.rolePermissions, currentUser, guardedRecord])

  const selectAppointment=useCallback(async(id,revision)=>{
    if(!currentUser)throw Error('Sign in again.')
    await guardedRecord('users',currentUser.id,[],old=>{
      if(!old||old.status!=='Active')throw Error('Account is inactive.')
      return changeAppointments(old,{action:'select',id,revision},[],{})
    },{logAction:'Selected appointment',logDetail:id})
  },[currentUser,guardedRecord])

  const importTransactionFeed = useCallback(async payload=>{
    if(!currentUser||currentUser.role!=='admin')throw new Error('Only an administrator can import a transaction feed.')
    if(!Array.isArray(payload)||!payload.length||payload.length>2000)throw new Error('Choose 1 to 2000 transactions.')
    const ids=payload.map(()=>uid('txn')),logId=uid('act'),now=todayISO()
    await idb.guardedMutation('transactions',ids[0],['users','rolePermissions','departments','activity'],(old,rows,write)=>{
      const actor=requireAction(rows,currentUser.id,'settings.manage')
      if(actor.role!=='admin'||old)throw new Error('Import unavailable. Sign in as administrator and retry.')
      const imported=prepareTransactionFeed(payload,rows,ids,now)
      for(const row of imported.slice(1))write('transactions',row)
      write('activity',{id:logId,userId:actor.id,userName:actor.name,action:'Imported local transaction feed',entityType:'transactions',entityId:ids[0],details:imported.length+' records imported; no external API used',remarks:'',timestamp:now,location:'Local browser',ip:'Not collected'})
      return imported[0]
    })
    const [transactions,activity]=await Promise.all([idb.getAll('transactions'),idb.getAll('activity')])
    setData(d=>({...d,transactions,activity}));broadcast('transactions');broadcast('activity')
    return ids.length
  },[currentUser,broadcast])

  const remove = useCallback(
    async (store, id, opts = {}) => {
      throw Error('Use an authorized record command instead of generic delete.')
      setData((d) => ({ ...d, [store]: d[store].filter((x) => x.id !== id) }))
      broadcast(store)
      if (opts.logAction) await logActivity(opts.logAction, store, id, opts.logDetail || '', opts.logRemarks)
    },
    [broadcast, logActivity,scopedWrite]
  )

  const saveFile = useCallback(
    async (fileId, name, blob) => {
      validateAttachment(blob,config.maxUploadMb)
      await idb.put('files', { id: fileId, name, blob })
      return fileId
    },
    []
  )

  // ---------------- notifications ----------------
  const notify = useCallback(
    async (userIds, type, title, body, link, remarks) => {
      const list = Array.isArray(userIds) ? userIds : [userIds]
      const active=await idb.getAll('users')
      const ids=list.includes('*')?['*']:[...new Set(list)].filter(id=>active.some(u=>u.id===id&&u.status==='Active'&&notificationAllowed(u,type)))
      const records = ids.map((userId) => ({
        id: uid('n'),
        userId,
        type,
        title,
        body: body || '',
        remarks: remarks || '',
        timestamp: todayISO(),
        readBy: [],
        link: link || ''
      }))
      await idb.bulkPut('notifications', records)
      setData((d) => ({ ...d, notifications: [...records, ...d.notifications] }))
      broadcast('notifications')
      return records
    },
    [broadcast]
  )

  const markNotificationRead = useCallback(async notif=>{
    if(!currentUser)return
    const updated=await idb.mutate('notifications',notif.id,latest=>{if(latest.userId!=='*'&&latest.userId!==currentUser.id)throw new Error('Notification unavailable.');return mergeReader(latest,currentUser.id)})
    setData(d=>({...d,notifications:d.notifications.map(n=>n.id===updated.id?updated:n)}));broadcast('notifications')
  },[currentUser,broadcast])
  const markAllNotificationsRead = useCallback(async()=>{
    if(!currentUser)return
    for(const n of data.notifications.filter(n=>(n.userId==='*'||n.userId===currentUser.id)&&!(n.readBy||[]).includes(currentUser.id)))await markNotificationRead(n)
  },[data.notifications,currentUser,markNotificationRead])

  const unreadCount = currentUser
    ? data.notifications.filter((n) => (n.userId === '*' || n.userId === currentUser.id) && !(n.readBy || []).includes(currentUser.id)).length
    : 0

  const unreadThreads = useMemo(() => {
    if (!currentUser) return new Set()
    return new Set(
      data.messages
        .filter((m) => m.from !== currentUser.id && (m.to || []).includes(currentUser.id) && !(m.readBy || []).includes(currentUser.id))
        .map((m) => m.threadId)
    )
  }, [data.messages, currentUser])

  // ---------------- email gateway ----------------
  const sendEmail = useCallback(
    async (to, subject, body) => {
      if (!config.emailSimulation) return
      const entry = { id: uid('e'), to, subject, body, timestamp: todayISO(), via: 'Email gateway' }
      await idb.put('emailOutbox', entry)
      setData((d) => ({ ...d, emailOutbox: [entry, ...d.emailOutbox] }))
      broadcast('emailOutbox')
    },
    [broadcast]
  )

  // ---------------- transactional communications ----------------
  const commitCommunication=useCallback(async options=>{
    const store=({Audit:'audits',Finding:'findings',Observation:'observations'})[options.contextType]
    if(!store)throw Error('Unsupported communication context.')
    let applied=false
    const result=await idb.guardedMutation(store,options.contextId,['users','rolePermissions','audits','departments','findings','commsLogs','notifications','activity','emailOutbox'],(old,rows,write)=>{
      if(options.mode!=='Automatic')liveCommandActor(rows,currentUser,[options.kind==='Escalation'?'observation.escalate':'reminders.send'])
      const plan=prepareDispatch(old,rows,{...options,actorId:currentUser?.id,email:config.emailSimulation},options.now??Date.now())
      if(!plan){if(!old)throw new Error('Record unavailable.');return old}
      applied=true;write('commsLogs',plan.log);write('activity',plan.activity)
      plan.notices.forEach(n=>write('notifications',n));plan.emails.forEach(e=>write('emailOutbox',e))
      return plan.next
    })
    if(applied){
      const names=[store,'commsLogs','notifications','activity','emailOutbox']
      const updates=await Promise.all(names.map(name=>idb.getAll(name)))
      setData(d=>({...d,...Object.fromEntries(names.map((name,i)=>[name,updates[i]]))}))
      names.forEach(broadcast)
    }
    return result
  },[broadcast,currentUser])
  useEffect(()=>{
    if(!ready||!currentUser)return
    let running=false,cancelled=false
    const run=async()=>{
      if(running||cancelled)return;running=true
      try{
        const observations=await idb.getAll('observations'),now=Date.now()
        for(const f of await idb.getAll('findings'))for(const kind of officialAutoEligibility(f,now)){if(cancelled)return;await commitCommunication({kind,contextType:'Finding',contextId:f.id,mode:'Automatic',now})}
        for(const o of observations)for(const kind of autoEligibility(o,now)){
          if(cancelled)return
          await commitCommunication({kind,contextType:'Observation',contextId:o.id,mode:'Automatic',now})
        }
      }catch(e){if(currentUser.role==='admin'&&!cancelled)toast('Automatic follow-up failed; will retry. '+e.message,'error')}
      finally{running=false}
    }
    run();const timer=setInterval(run,60000)
    const visible=()=>{if(document.visibilityState==='visible')run()}
    document.addEventListener('visibilitychange',visible)
    return()=>{cancelled=true;clearInterval(timer);document.removeEventListener('visibilitychange',visible)}
  },[ready,currentUser?.id,commitCommunication,toast])

  // Broadcasts and their notifications are committed atomically. A deterministic
  // notification ID plus the scheduled status prevents duplicate delivery across tabs.
  const noticeMutation=useCallback(async(id,operation,input)=>{
    const result=await idb.guardedMutation('notices',id,['users','notifications','activity','rolePermissions','departments','audits'],(old,rows,write)=>{
      const actor=rows.users.find(u=>u.id===currentUser?.id&&u.status==='Active')
      const now=Date.now(), timestamp=new Date(now).toISOString()
      let next=old, plan=null, action=''
      if(operation==='create'){
        if(old||!actor)throw new Error('Notice cannot be created.')
        next=prepareNotice(rows,actor.id,input,id,now)
        if(!next.scheduledAt){plan=deliverNotice(next,rows,now);next=plan.notice}
        action=next.status==='Sent'?'Broadcast notice':'Scheduled notice'
      }else if(operation==='deliver'){
        if(!actor||!old)return old
        plan=deliverNotice(old,rows,now)
        if(!plan)return old
        next=plan.notice;action=next.status==='Sent'?'Broadcast scheduled notice':'Cancelled scheduled notice'
      }else if(operation==='cancel'){
        next=cancelNotice(old,actor,now,rows,input?.revision);action='Cancelled notice'
      }else if(operation==='edit'){
        next=editNotice(old,rows,actor,input,now);action='Revised scheduled notice'
      }else if(operation==='acknowledge'){
        next=acknowledgeNotice(old,actor,now);action='Acknowledged official notice'
      }else if(operation==='read'){
        if(!actor||!old||!noticeVisible(actor,old)||old.status!=='Sent'||!old.recipientIds.includes(actor.id))return old
        next={...old,readBy:[...new Set([...(old.readBy||[]),actor.id])]}
        const n=rows.notifications.find(n=>n.id===id+':notice:'+actor.id)
        if(n)write('notifications',{...n,readBy:[...new Set([...(n.readBy||[]),actor.id])]})
      }
      if(plan)plan.notifications.forEach(n=>write('notifications',n))
      if(action)write('activity',{id:uid('act'),userId:operation==='deliver'?next.senderId:actor?.id,userName:operation==='deliver'?next.senderName:actor?.name,action,entityType:'notices',entityId:id,details:next.title+' ('+next.recipientIds.length+' recipients)',remarks:'',timestamp,location:'Local browser',ip:''})
      return next
    })
    const names=['notices','notifications','activity']
    const updates=await Promise.all(names.map(n=>idb.getAll(n)))
    setData(d=>({...d,...Object.fromEntries(names.map((n,i)=>[n,updates[i]]))}))
    names.forEach(broadcast)
    return result
  },[currentUser?.id,broadcast])
  useEffect(()=>{
    if(!ready||!currentUser)return
    let running=false,stopped=false
    const tick=async()=>{
      if(running||stopped)return
      running=true
      try{
        const notices=await idb.getAll('notices')
        for(const n of notices){
          if(stopped)break
          if(n.status==='Scheduled'&&(!n.scheduledAt||Date.parse(n.scheduledAt)<=Date.now()))await noticeMutation(n.id,'deliver')
        }
      }catch(error){if(!stopped)console.error('Scheduled notices will retry',error)}
      finally{running=false}
    }
    tick()
    const timer=setInterval(tick,15000)
    const resume=()=>{if(document.visibilityState==='visible')tick()}
    document.addEventListener('visibilitychange',resume)
    return()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
  },[ready,currentUser?.id,noticeMutation])

  const addUPDemoDirectory=useCallback(async()=>{
    if(!config.seedDemoData)throw new Error('Demo directory is disabled for this workspace.')
    const fixtures=buildUPDemoDirectory(config.defaultPassword)
    const id=uid('act')
    let counts={users:0,departments:0}
    await idb.guardedMutation('activity',id,['users','departments'],(old,rows,write)=>{
      const actor=rows.users.find(u=>u.id===currentUser?.id&&u.role==='admin'&&u.status==='Active')
      if(!actor)throw new Error('Administrator access required.')
      const additions=planUPDemoAdditions(rows,fixtures)
      counts={users:additions.users.length,departments:additions.departments.length}
      for(const d of additions.departments)write('departments',d)
      for(const u of additions.users)write('users',u)
      return {id,userId:actor.id,userName:actor.name,action:'Added synthetic UP demo directory',entityType:'users',entityId:id,details:counts.users+' accounts; '+counts.departments+' departments',remarks:'Local prototype fixtures only',timestamp:todayISO(),location:'Local browser',ip:''}
    })
    const names=['users','departments','activity']
    const updates=await Promise.all(names.map(n=>idb.getAll(n)))
    setData(d=>({...d,...Object.fromEntries(names.map((n,i)=>[n,updates[i]]))}))
    names.forEach(broadcast)
    return counts
  },[currentUser?.id,broadcast])
  const addDemoScenarios=useCallback(async(preview=false)=>{
    if(!config.seedDemoData)throw Error('Demo data is disabled for this workspace.')
    const snapshot=await idb.snapshot(),actor=snapshot.users.find(u=>u.id===currentUser?.id&&u.role==='admin'&&u.status==='Active');if(!actor)throw Error('Administrator required.')
    const plan=rows=>planScenarioAdditions(rows,buildDemoScenarios(config.defaultPassword,rows.rolePermissions));const count=rows=>Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.length]));if(preview)return count(plan(snapshot));let counts
    const id=uid('act');await idb.guardedMutation('activity',id,[...DEMO_SCENARIO_STORES,'rolePermissions'],(old,rows,write)=>{if(!rows.users.some(u=>u.id===actor.id&&u.role==='admin'&&u.status==='Active'))throw Error('Administrator required.');const additions=plan(rows);counts=count(additions);for(const [store,records] of Object.entries(additions))for(const row of records)write(store,row);return {id,userId:actor.id,userName:actor.name,action:'Added synthetic V-0.3 scenarios',entityType:'users',entityId:id,details:JSON.stringify(counts),timestamp:todayISO(),remarks:'Synthetic only; no role permissions changed',location:'Local browser',ip:''}})
    const names=[...DEMO_SCENARIO_STORES.filter(n=>n!=='files'),'activity'];const values=await Promise.all(names.map(n=>idb.getAll(n)));setData(d=>({...d,...Object.fromEntries(names.map((n,i)=>[n,values[i]]))}));names.forEach(broadcast);return counts
  },[currentUser?.id,broadcast])
  // ---------------- workspace data reset ----------------
  const resetWorkspaceData = useCallback(async () => {
    const seed = buildAllSeedData()
    // Use the same verified atomic replacement path as backup restore.
    const loaded = await idb.applyBackup({ mode: 'replace', rows: seed }, currentUser?.id, config.defaultPassword)
    ls.set('seeded_version', SEED_VERSION)
    ls.set('seed_integrity', SEED_VERSION)
    setData(Object.fromEntries(DATA_STORES.map(store => [store, loaded[store]])))
    setWorkspaceEmpty(false)
    setLoadError(false)
    broadcast('__replaced__')
    invalidateSession('Demo workspace reset. Please sign in again.')
  }, [currentUser?.id, broadcast, invalidateSession])

  const wipeAllData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') throw new Error('Only an administrator can clear the workspace.')
    await idb.applyBackup({mode:'replace',rows:Object.fromEntries(STORES.map(name=>[name,[]]))},currentUser.id,config.defaultPassword)
    ls.remove('seeded_version')
    ls.remove('seed_integrity')
    setData(emptyData)
    setWorkspaceEmpty(true)
    setLoadError(false)
    broadcast('__replaced__')
    invalidateSession('Workspace cleared. Initialize demo content or restore a backup.')
  }, [currentUser, broadcast, invalidateSession])

  const importData = useCallback(async (json) => {
    const plan = parseWorkspaceBackup(json, STORES)
    const loaded = await idb.applyBackup(plan, currentUser?.id, config.defaultPassword)
    setData(Object.fromEntries(DATA_STORES.map(store => [store,loaded[store]])))
    setWorkspaceEmpty(STORES.every(store => loaded[store].length===0))
    setLoadError(false)
    if (plan.mode === 'replace') {
      invalidateSession('Workspace restored. Please sign in with the configured demo password.')
      broadcast('__replaced__')
    } else broadcast('__all__')
    return plan.mode
  }, [currentUser?.id, broadcast, invalidateSession])

  const exportData = useCallback(async () => {
    const snapshot=await idb.snapshot()
    const actor=snapshot.users.find(u=>u.id===currentUser?.id)
    if(actor?.role!=='admin'||actor.status!=='Active'||!canAction(actor,'settings.manage',snapshot.rolePermissions))throw Error('Only an active technical administrator can export a complete workspace backup.')
    const backup = await buildWorkspaceBackup(snapshot, config.appName)
    return JSON.stringify(backup, null, 2)
  }, [currentUser?.id])

  const readFile=useCallback(async fileId=>{
    return idb.readAuthorizedFile(fileId,snapshot=>{
      const actor=resolveActor(snapshot.users.find(u=>u.id===currentUser?.id))
      return !!actor&&actor.status==='Active'&&actor.appointment?.id===currentUser?.appointment?.id&&fileVisible(fileId,visibleWorkspace(snapshot,actor),actor)
    })
  },[currentUser?.id,currentUser?.appointment?.id])
  const readCommitteeMeeting=useCallback(async id=>{const snapshot=await idb.snapshot(),actor=resolveActor(snapshot.users.find(u=>u.id===currentUser?.id));if(!actor||actor.status!=='Active'||actor.appointment?.id!==currentUser?.appointment?.id)throw Error('Current appointment changed.');const m=snapshot.committeeMeetings.find(x=>x.id===id),c=snapshot.committees.find(x=>x.id===m?.committeeId);if(!currentCommitteeMember(c,actor,snapshot))throw Error('Named committee appointment required.');const projected=committeeProjection(snapshot,actor).committeeMeetings.find(x=>x.id===id);if(!projected)throw Error('Meeting unavailable.');return projected},[currentUser?.id,currentUser?.appointment?.id])
  const visible=visibleWorkspace(data,currentUser)
  const contactIds=new Set(visible.users.map(u=>u.id))
  const value = {
    readFile, readCommitteeMeeting, data: visible, ready, workspaceEmpty, loadError, currentUser, usersNamed:usersNamed.filter(u=>contactIds.has(u.id)),
    save, updateRecord, guardedRecord, remove, saveFile, logActivity, can, setRolePermissions, selectAppointment,
    notify, markNotificationRead, markAllNotificationsRead, unreadCount, unreadThreads,
    sendEmail, commitCommunication, noticeMutation, toast, toasts,
    resetWorkspaceData, wipeAllData, importData, exportData, importTransactionFeed, addUPDemoDirectory, addDemoScenarios
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  return useContext(DataContext)
}
