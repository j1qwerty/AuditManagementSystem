import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import config from '../lib/config'
import { DEMOS, DEMO_ORDER } from '../lib/demoSteps'
import { runDemo } from '../lib/demoRunner'

export function DemoButton({ onClick, all = false, workflowId }) {
  return <button type="button" className="btn btn-primary btn-sm" onClick={onClick} data-demo-launch={all ? 'all' : 'single'} data-demo-workflow={workflowId}>
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11L13 8z"/></svg>
    {all ? 'Demo all workflows' : 'Demo'}
  </button>
}

// Speed presets for the demo control bar. The value stays a live ref so a
// running demo picks up changes immediately; the state copy is only for the
// active-pill display.
const SPEEDS = [
  { value: 0.5, label: '0.5×' },
  { value: 1, label: '1×' },
  { value: 1.5, label: '1.5×' },
  { value: 2, label: '2×' },
  { value: 4, label: '4×' }
]

export default function WorkflowDemo({ ids, flows, onClose }) {
  const [key] = useState(() => 'demo-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)))
  const [progress,setProgress] = useState({index:0,total:0,message:'Preparing a separate sample workspace…'})
  const [status,setStatus] = useState('running')
  const [completed,setCompleted] = useState([])
  const control = useRef({paused:false,cancelled:false})
  const frame = useRef(null)
  const started = useRef(false)
  // Automated runs (?demoTest=1) lock a fast speed and hide the manual controls.
  const autoSpeed = new URLSearchParams(window.location.search).get('demoTest') === '1' ? .02 : null
  const speedRef = useRef(autoSpeed ?? 1)
  const [speed,setSpeed] = useState(autoSpeed ?? 1)
  const url = new URL(window.location.href)
  url.searchParams.set('workflowDemo',key)
  url.hash='/login'
  const close = () => { control.current.cancelled=true; onClose() }
  const changeSpeed = (v) => { speedRef.current = v; setSpeed(v) }
  useEffect(() => {
    control.current.cancelled=false
    const old=document.body.style.overflow
    document.body.style.overflow='hidden'
    const escape=(event)=>{if(event.key==='Escape') close()}
    window.addEventListener('keydown',escape)
    return () => {
      control.current.cancelled=true
      document.body.style.overflow=old
      window.removeEventListener('keydown',escape)
      const prefix=config.storagePrefix+'_'+key+'_'
      // Removing this iframe releases its private database connection.
      setTimeout(()=>{
        if(frame.current) return // React StrictMode's simulated cleanup
        for(let i=localStorage.length-1;i>=0;i--) {
          const k=localStorage.key(i); if(k?.startsWith(prefix)) localStorage.removeItem(k)
        }
        indexedDB.deleteDatabase(config.dbName+'_'+key)
      },300)
    }
  },[])
  const start=async()=>{
    if(started.current) return
    started.current=true
    try {
      for(const id of ids) {
        const flow=flows.find(f=>f.id===id)
        const steps=DEMOS[id]().map(s=>({...s,flow:flow.title}))
        await runDemo({frame:frame.current,steps,update:setProgress,control:control.current,speed:()=>speedRef.current})
        setCompleted(v=>[...v,id])
      }
      setStatus('complete')
    } catch(error) {
      if(!control.current.cancelled) { setStatus('error'); setProgress(v=>({...v,message:v.message+' — '+error.message})) }
    }
  }
  const pause=()=>{
    control.current.paused=!control.current.paused
    setStatus(control.current.paused?'paused':'running')
  }
  const pct = progress.total ? Math.round((progress.index / progress.total) * 100) : 0
  return createPortal(<div role="dialog" aria-label="Workflow demonstration" data-demo-status={status} style={{position:'fixed',inset:0,zIndex:10000,display:'flex',flexDirection:'column',background:'var(--surface, white)'}}>
    <iframe ref={frame} src={url.href} onLoad={start} title="Isolated workflow demo workspace" style={{width:'100%',flex:1,border:0,pointerEvents:'none'}}/>
    <div className="demo-control-bar" data-demo-bar>
      <div className="demo-bar-progress">
        <div className="demo-bar-title">
          <strong>{progress.flow || 'Workflow demonstration'} · {completed.length}/{ids.length} workflows finished</strong>
          <div className="small" role="status" aria-live="polite" data-demo-message>{status==='complete'?'All selected workflows completed.':status==='error'?'Demo stopped with an error.':progress.message}</div>
        </div>
        <div className="demo-bar-meta muted small">Sample workspace only. Your existing data is not changed. {progress.index}/{progress.total} steps in this workflow.</div>
        <progress className="demo-progress" max={progress.total||1} value={progress.index} style={{width:'100%',height:8}} data-demo-progress={pct}/>
      </div>
      {autoSpeed==null && (
        <div className="demo-bar-speed" role="group" aria-label="Demo speed">
          <span className="demo-speed-cap">Speed</span>
          {SPEEDS.map((s) => (
            <button key={s.value} type="button" className={'demo-speed-btn' + (speed === s.value ? ' active' : '')} aria-pressed={speed === s.value} title={s.value === 1 ? 'Normal pace' : `${s.value} times normal pace`} onClick={() => changeSpeed(s.value)}>{s.label}</button>
          ))}
        </div>
      )}
      <div className="demo-bar-actions">
        {(status==='running'||status==='paused') && <button className="btn btn-secondary" onClick={pause}>{status==='paused'?'Resume':'Pause'}</button>}
        <button className="btn btn-secondary" onClick={close}>{status==='running'||status==='paused'?'Stop demo':'Close demo'}</button>
      </div>
    </div>
    <div hidden data-demo-completed={completed.join(',')} data-demo-expected={DEMO_ORDER.length}/>
  </div>,document.body)
}
