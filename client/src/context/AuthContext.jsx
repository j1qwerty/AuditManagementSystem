// Authentication context. The session is isolated per browser tab; user records live
// in IndexedDB (created by the seed). Every login/logout is recorded in the
// loginEvents store (session tracking with IP, browser and device info).
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import ls from '../lib/storage'
import idb from '../lib/db'
import config from '../lib/config'
import { uid, stableIp } from '../lib/utils'
import { resetNavHistory, suppressNextNavPush } from '../lib/router'

const AuthContext = createContext(null)
const sessionKey=config.storagePrefix+'_session'
function loadSession(){try{return JSON.parse(sessionStorage.getItem(sessionKey)||'null')}catch{return null}}
function clearStoredSession(){try{sessionStorage.removeItem(sessionKey)}catch{}ls.remove('session')}
function persistSession(session){sessionStorage.setItem(sessionKey,JSON.stringify(session))}

function browserInfo() {
  const ua = navigator.userAgent
  let browser = 'Browser'
  if (ua.includes('Edg/')) browser = 'Edge ' + (ua.split('Edg/')[1] || '').split('.')[0]
  else if (ua.includes('Chrome/')) browser = 'Chrome ' + (ua.split('Chrome/')[1] || '').split('.')[0]
  else if (ua.includes('Firefox/')) browser = 'Firefox ' + (ua.split('Firefox/')[1] || '').split('.')[0]
  else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Safari'
  let os = 'Unknown OS'
  if (ua.includes('Windows')) os = 'Windows'
  else if (ua.includes('Mac OS')) os = 'macOS'
  else if (ua.includes('Android')) os = 'Android'
  else if (ua.includes('Linux')) os = 'Linux'
  const device = /Mobi|Android/i.test(ua) ? 'Mobile' : 'Desktop'
  return { browser, os, device }
}

async function recordLoginEvent(user, via, status) {
  const info = browserInfo()
  const entry = {
    id: uid('le'),
    userId: user.id,
    userName: user.name,
    timestamp: new Date().toISOString(),
    ip: stableIp(user.id + '|' + new Date().toDateString()),
    ...info,
    via,
    status
  }
  await idb.put('loginEvents', entry)
  return entry
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession)
  const [booted, setBooted] = useState(false)
  // One-line message shown on the sign-in screen after a session was ended
  // involuntarily (database reset, account removed, timeout).
  const [sessionNotice, setSessionNotice] = useState(null)

  // Clear an unusable session and land the user on the sign-in page with an
  // explanation instead of a dead-end screen. Used for timed-out sessions and
  // for sessions whose account no longer exists after a database reset.
  const invalidateSession = useCallback((notice) => {
    clearStoredSession()
    resetNavHistory()
    suppressNextNavPush()
    setSession(null)
    setSessionNotice(notice || null)
  }, [])

  const clearSessionNotice = useCallback(() => setSessionNotice(null), [])

  useEffect(()=>{ls.remove('session');setBooted(true)},[])
  useEffect(()=>{
    if(!session)return
    let timer
    let cancelled=false
    const check=async()=>{
      clearTimeout(timer)
      const loginAt=Date.parse(session.loginAt), ttl=config.sessionTimeoutMin*60000
      if(!Number.isFinite(loginAt)||loginAt>Date.now()+60000||(ttl>0&&Date.now()-loginAt>=ttl)){
        invalidateSession('Your session has timed out. Please sign in again.');return
      }
      if(ttl>0)timer=setTimeout(check,Math.max(0,Math.min(2147483647,loginAt+ttl-Date.now())))
      try{
        const user=await idb.get('users',session.userId)
        if(!cancelled&&(!user||user.status!=='Active'))invalidateSession('Your account is no longer active. Please sign in again.')
      }catch{/* workspace loader displays read failure */}
    }
    check();window.addEventListener('focus',check)
    return()=>{cancelled=true;clearTimeout(timer);window.removeEventListener('focus',check)}
  },[session,invalidateSession])

  const completeLogin=async(user,via,password)=>{
    let current
    try{
      current=await idb.mutate('users',user.id,latest=>{
        if(latest.status!=='Active'||(via==='Password'&&latest.password!==password))throw new Error('Account details changed. Please sign in again.')
        return {...latest,lastLogin:new Date().toISOString()}
      })
      const s={userId:current.id,loginAt:new Date().toISOString(),via,ip:stableIp(current.id+'|'+new Date().toDateString())}
      persistSession(s)
      suppressNextNavPush();resetNavHistory();setSession(s);setSessionNotice(null)
      let warning
      try{await recordLoginEvent(current,via,'Success')}catch{warning='Signed in, but the sign-in history could not be saved.'}
      if(typeof BroadcastChannel!=='undefined'){const channel=new BroadcastChannel(config.syncChannel);channel.postMessage({store:'users'});channel.postMessage({store:'loginEvents'});channel.close()}
      const {password:discard,...safe}=current;return {ok:true,user:safe,warning}
    }catch(error){clearStoredSession();setSession(null);return {ok:false,error:error.message||'Could not save your session.'}}
  }
  const login=async(email,password)=>{
    try{
      const users=await idb.getAll('users'), matches=users.filter(u=>String(u.email||'').trim().toLowerCase()===String(email).trim().toLowerCase())
      if(matches.length!==1)return {ok:false,error:matches.length?'This email is shared by multiple accounts. Contact the administrator.':'No account found with this email.'}
      const user=matches[0]
      if(user.password!==password){try{await recordLoginEvent(user,'Password','Failed')}catch{}return {ok:false,error:'Incorrect password.'}}
      if(user.status!=='Active')return {ok:false,error:'This account is deactivated.'}
      return completeLogin(user,'Password',password)
    }catch{return {ok:false,error:'Could not read your account. Try again.'}}
  }
  const loginDemo=async(id)=>{
    if(!config.seedDemoData)return {ok:false,error:'Demo sign-in disabled.'}
    try{const user=await idb.get('users',id);if(!user||user.status!=='Active')return {ok:false,error:'Demo account unavailable.'};return completeLogin(user,'Password',user.password)}catch{return {ok:false,error:'Could not read demo account.'}}
  }
  const loginWithSSO=async()=>{
    if(!config.ssoEnabled)return {ok:false,error:'Simulated SSO is disabled.'}
    try{
      const users=await idb.getAll('users')
      const user=users.find(u=>u.role==='director'&&u.status==='Active'&&!u.demo)||users.find(u=>u.role==='director'&&u.status==='Active')||users.find(u=>u.status==='Active')
      if(!user)return {ok:false,error:'No active accounts are available.'}
      return completeLogin(user,config.ssoProviderName)
    }catch{return {ok:false,error:'Could not read your account. Try again.'}}
  }
  const logout = () => {
    clearStoredSession()
    resetNavHistory()
    setSession(null)
    setSessionNotice(null)
  }

  const value = { session, booted, sessionNotice, clearSessionNotice, login, loginDemo, loginWithSSO, logout, setSession, invalidateSession }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
