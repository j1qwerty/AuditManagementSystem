// The player only talks to the DOM of the isolated demo iframe.
// `speed` may be a number or a live getter, so the player picks up
// mid-run speed changes from the demo control bar.
import config from './config.js'
const normalize = (v) => String(v || '').replace(/\s+/g,' ').trim().toLowerCase()
const matches = (actual, expected) => normalize(actual).includes(normalize(expected))
const visible = (el) => {
  if (!el || !el.isConnected) return false
  const s = el.ownerDocument.defaultView.getComputedStyle(el)
  return s.display !== 'none' && s.visibility !== 'hidden' && (el.getClientRects().length > 0 || el.type === 'checkbox')
}
function candidates(root, spec) {
  let base = spec.scope ? locate(root,spec.scope) : root
  if (!base) return []
  let list = [...base.querySelectorAll(spec.q)].filter(visible)
  if (spec.text) list = list.filter(el => matches(el.textContent,spec.text))
  if (spec.label) list = list.filter(el => matches(el.querySelector(':scope > label')?.textContent,spec.label))
  if (spec.hasOption) list = list.filter(el => [...el.querySelectorAll('option')].some(o => matches(o.textContent,spec.hasOption)))
  return list
}
export function locate(root, spec) {
  if (!spec) return null
  const list = candidates(root,spec)
  return spec.last ? list.at(-1) : list[spec.index || 0]
}
function enabled(el) { return el && !el.disabled && el.getAttribute('aria-disabled') !== 'true' }
const wait = (ms) => new Promise(resolve => setTimeout(resolve,ms))
function setValue(el,value) {
  const w = el.ownerDocument.defaultView
  const prototype = el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? w.HTMLSelectElement.prototype : w.HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype,'value').set.call(el,value)
  el.dispatchEvent(new w.Event('input',{bubbles:true}))
  el.dispatchEvent(new w.Event('change',{bubbles:true}))
}
export async function runDemo({frame, steps, update, control, speed = 1}) {
  // `speed` can be a number or a () => number getter; the getter is read on
  // every wait so the control bar's speed buttons apply mid-run.
  const rate = () => (typeof speed === 'function' ? speed() : speed) || 1
  const doc = () => frame.contentDocument
  let highlighted = null
  let previous = null
  function clearHighlight() {
    if (highlighted && previous) {
      highlighted.style.outline = previous.outline
      highlighted.style.outlineOffset = previous.offset
      highlighted.style.boxShadow = previous.shadow
    }
    highlighted = previous = null
  }
  async function checkpoint() {
    if (control.cancelled) throw new Error('Demo stopped')
    while (control.paused && !control.cancelled) await wait(60)
    if (control.cancelled) throw new Error('Demo stopped')
  }
  async function delay(ms) {
    const factor = rate()
    const duration = Math.max(factor < .1 ? 100 : 0,ms * factor)
    let elapsed = 0
    while (elapsed < duration) { await checkpoint(); const tick = Math.min(60,duration-elapsed); await wait(tick); elapsed += tick }
    await checkpoint()
  }
  async function acquire(spec, needEnabled = false) {
    let remaining = 15000
    while (remaining > 0) {
      await checkpoint()
      const root = doc()
      const el = root && locate(root,spec)
      if (el && (!needEnabled || enabled(el))) return el
      await wait(100); remaining -= 100
    }
    const root=doc(), candidate=root&&locate(root,spec)
    const screen=normalize(root?.querySelector('.page-content')?.innerText).slice(-1000)
    throw new Error((candidate&&!enabled(candidate)?'Control is disabled: ':'Could not find ') + (spec.text || spec.label || spec.q) + '. Screen: '+screen)
  }
  async function highlight(el) {
    clearHighlight()
    highlighted = el
    previous = {outline:el.style.outline,offset:el.style.outlineOffset,shadow:el.style.boxShadow}
    el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
    el.style.outline = '3px solid #f59e0b'
    el.style.outlineOffset = '3px'
    el.style.boxShadow = '0 0 0 6px rgba(245,158,11,.22)'
    await delay(1100)
  }
  async function click(spec) {
    const el = await acquire(spec,true)
    await highlight(el)
    await checkpoint()
    if (!el.isConnected || !enabled(el)) throw new Error('Control changed before click')
    el.click()
    await delay(600)
  }
  try {
    for (let i=0;i<steps.length;i++) {
      const step=steps[i]
      await checkpoint()
      update({index:i+1,total:steps.length,message:step.message,flow:step.flow})
      if (step.kind==='role') {
        // Use the real sign-out and quick access controls, not auth internals.
        const current = locate(doc(),{q:'.user-chip'})
        if (current && !matches(current.textContent,step.value)) {
          await click({q:'.user-chip'})
          await click({q:'button.menu-item',text:'Sign out'})
        }
        if (!current || !matches(current.textContent,step.value)) {
          await click({q:'button.role-chip',text:step.value})
          for(let n=0;n<150 && frame.contentWindow.location.hash!=='#/dashboard';n++){await checkpoint();await wait(100)}
          if(frame.contentWindow.location.hash!=='#/dashboard')throw Error('Sign-in navigation did not finish')
        }
        await acquire({q:'.user-chip',text:step.value})
      } else if(step.kind==='account'){
        const current=locate(doc(),{q:'.user-chip'})
        if(current&&!matches(current.textContent,step.value.name)){await click({q:'.user-chip'});await click({q:'button.menu-item',text:'Sign out'})}
        if(!current||!matches(current.textContent,step.value.name)){
          const email=await acquire({q:'input[type=email]'},true);await highlight(email);setValue(email,step.value.email)
          const password=await acquire({q:'input[type=password]'},true);await highlight(password);setValue(password,config.defaultPassword)
          await click({q:'button[type=submit]',text:'Sign in'})
          for(let n=0;n<150&&frame.contentWindow.location.hash!=='#/dashboard';n++){await checkpoint();await wait(100)}
          if(frame.contentWindow.location.hash!=='#/dashboard')throw Error('Named demo account could not sign in')
        }
        await acquire({q:'.user-chip',text:step.value.name})
      } else if (step.kind==='completeChecklist') {
        for(let n=0;n<100;n++){
          await checkpoint()
          const el=locate(doc(),step.target)
          if(!el)break
          const item=el.closest('.check-item')?.textContent || 'verification item'
          update({index:i+1,total:steps.length,message:'Complete after verification: '+item.slice(0,150),flow:step.flow})
          await highlight(el);setValue(el,'Completed')
          for(let k=0;k<100 && el.isConnected && !el.classList.contains('done');k++){await checkpoint();await wait(100)}
          if(el.isConnected&&!el.classList.contains('done'))throw Error('Checklist status was not saved')
          await delay(500)
        }
        if(locate(doc(),step.target))throw Error('Some verification items are incomplete')
      } else if (step.kind==='click') {
        await click(step.target)
      } else {
        const el=await acquire(step.target,step.kind!=='observe')
        await highlight(el)
        if (step.kind==='fill') {
          el.focus()
          const value=String(step.value)
          if (el.type==='date' || el.type==='number' || rate()<.1) setValue(el,value)
          else {
            setValue(el,'')
            for (let n=1;n<=value.length;n+=Math.max(1,Math.ceil(value.length/20))) {
              await checkpoint(); setValue(el,value.slice(0,n)); await delay(35)
            }
            setValue(el,value)
          }
        } else if (step.kind==='select') {
          const option=[...el.options].find(o=>o.value===step.value || normalize(o.textContent)===normalize(step.value))
            || [...el.options].find(o=>matches(o.textContent,step.value))
          if (!option) throw new Error('Option not found: '+step.value)
          setValue(el,option.value)
        } else if (step.kind==='check') {
          if (el.checked!==step.value) el.click()
        } else if (step.kind==='toggleTwice') {
          const original=el.checked
          el.click(); await delay(700)
          const changed=await acquire(step.target,true)
          if(changed.checked===original) throw new Error('Permission did not change')
          changed.click(); await delay(700)
          if((await acquire(step.target,true)).checked!==original) throw new Error('Permission was not restored')
        } else if (step.kind==='file') {
          const w=el.ownerDocument.defaultView, transfer=new w.DataTransfer()
          transfer.items.add(new w.File([step.content || 'Synthetic audit walkthrough sample. No real records.'],step.value,{type:step.mime || 'text/plain'}))
          el.files=transfer.files
          el.dispatchEvent(new w.Event('change',{bubbles:true}))
        } else if (step.kind!=='observe') throw new Error('Unknown demo action: '+step.kind)
        await delay(400)
      }
      clearHighlight()
    }
    return true
  } finally { clearHighlight() }
}
