import {retentionRegistered} from '../lib/retentionRegistry.js'
import { recordMetadata, retentionProtected, validateRetentionChange } from '../lib/tenderRules.js'
// Document Repository - central store with version control, preview, sharing
// and full-text search. Supports PDF, images, text, Word and Excel/CSV files.
import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import {
  Badge, DataTable, PageHead, Modal, ConfirmDialog, StatCard, UserPicker, FilePreviewModal, Avatar, InfoTip, SectionTitle
} from '../components/ui'
import config from '../lib/config'
import { requireAction } from '../lib/planningRules'
import { documentAccess,validateAttachment,fileIds,fileReferenced,appendVersion } from '../lib/documentRules'
import { uid, fmtDate, fmtDateTime, fmtBytes, fileKind, cx } from '../lib/utils'

const CATEGORIES = ['Policy', 'Guideline', 'Template', 'Report', 'Circular', 'Working Paper', 'Correspondence']
const KINDS = ['pdf', 'image', 'word', 'excel', 'text']

const KIND_META = {
  pdf: { label: 'PDF', color: '#cc004e', soft: '#ffe5ef' },
  image: { label: 'Image', color: '#0488fb', soft: '#e6f3ff' },
  word: { label: 'Word', color: '#036dc9', soft: '#cde7fe' },
  excel: { label: 'Excel / CSV', color: '#0f9d6e', soft: '#e7f6ef' },
  text: { label: 'Text', color: '#8d7f9a', soft: 'var(--surface-2)' },
  other: { label: 'File', color: '#70428a', soft: '#f3eef7' }
}

export default function Documents() {
  const { data, guardedRecord, notify, currentUser, can, toast, readFile } = useData()
  const [catF, setCatF] = useState('all')
  const [kindF, setKindF] = useState('all')
  const [deptF, setDeptF] = useState('all')
  const [archiveF,setArchiveF]=useState('active')
  const [preview, setPreview] = useState(null)
  const [history,setHistory]=useState(null)
  const [busy,setBusy]=useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [shareDoc, setShareDoc] = useState(null)
  const [versionDoc, setVersionDoc] = useState(null)
  const [editDoc, setEditDoc] = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)

  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'
  const kindOf = (d) => fileKind(d.name || d.type)

  const allowed = (d,action='view')=>documentAccess(currentUser,d,action,can)
  const visible=data.documents.filter(d=>allowed(d))
  const currentPreview=preview&&visible.find(d=>d.id===preview.id)
  const currentHistory=history&&visible.find(d=>d.id===history)
  const rows = useMemo(
    () =>
      visible
        .filter((d) => catF === 'all' || d.category === catF)
        .filter((d) => kindF === 'all' || kindOf(d) === kindF)
        .filter((d) => deptF === 'all' || d.departmentId === deptF)
        .filter(d=>archiveF==='all'||(archiveF==='archived')===!!d.archivedAt),
    [visible, catF, kindF, deptF,archiveF]
  )

  const stores=['users','rolePermissions','files','audits','findings','recordRequests','correspondence','ruleReferences','retentionRecords']
  const authorize=(rows,old,action,key)=>{
    const actor=requireAction(rows,currentUser.id,key)
    if(!documentAccess(actor,old,action,()=>true))throw new Error('Document access has changed.')
    return actor
  }
  const run=async fn=>{if(busy)return;setBusy(true);try{await fn()}catch(e){toast(e.message||'Could not save. Check storage and retry.','error')}finally{setBusy(false)}}
  const upload = form=>run(async()=>{
    const {name,file,category,departmentId,description,tags}=form
    validateAttachment(file,config.maxUploadMb)
    const fileId=uid('docf'), id=uid('doc'),now=new Date().toISOString()
    await guardedRecord('documents',id,stores,(old,rows,write)=>{
      const actor=requireAction(rows,currentUser.id,'document.upload')
      if(actor.role==='coordinator'&&departmentId&&departmentId!==actor.departmentId)throw new Error('Choose your own department.')
      write('files',{id:fileId,name:file.name||name,blob:file})
      return {id,...recordMetadata(form),name:name.trim(),category,departmentId:departmentId||null,ownerId:actor.id,ownerName:actor.name,accessPolicy:'restricted',tags:tags?tags.split(',').map(t=>t.trim()).filter(Boolean):[],size:file.size,type:file.type,uploadedAt:now,versions:[{v:1,uploadedAt:now,by:actor.name,size:file.size,fileId,name:file.name||name,type:file.type,note:'Initial upload'}],sharedWith:[],description:description||'',fileId}
    },{logAction:'Uploaded document',logDetail:name})
    setUploadOpen(false);toast('Document uploaded')
  })
  const uploadVersion=({note,file})=>run(async()=>{
    validateAttachment(file,config.maxUploadMb)
    const captured=versionDoc,fileId=uid('docf'),now=new Date().toISOString()
    try{
      const updated=await guardedRecord('documents',captured.id,stores,(old,rows,write)=>{
        const actor=authorize(rows,old,'edit','document.upload')
        if(old.archivedAt)throw new Error('Restore the archived document before uploading a revision.')
        const next=appendVersion(old,captured.fileId,file,actor,fileId,note,now)
        write('files',{id:fileId,name:file.name,blob:file});return next
      },{logAction:'Uploaded new version',logDetail:captured.name})
      setVersionDoc(null);toast('Version '+updated.versions.at(-1).v+' uploaded')
      await notify(updated.sharedWith.map(s=>s.userId),'Integration','Document updated — '+updated.name,'A new version is available.','#/documents')
    }catch(e){
      const latest=await import('../lib/db').then(m=>m.default.get('documents',captured.id))
      if(latest&&latest.fileId!==captured.fileId)setVersionDoc(latest)
      throw e
    }
  })
  const share=grants=>run(async()=>{
    const doc=shareDoc
    const updated=await guardedRecord('documents',doc.id,['users','rolePermissions'],(old,rows)=>{
      authorize(rows,old,'share','document.share')
      const sharedWith=Object.entries(grants).filter(([,p])=>['View','Edit'].includes(p)).map(([id,permission])=>{
        const user=rows.users.find(u=>u.id===id&&u.status==='Active')
        if(!user||id===old.ownerId)throw new Error('Choose active recipients only.')
        return {userId:id,name:user.name,permission}
      })
      return {...old,accessPolicy:'restricted',sharedWith}
    },{logAction:'Updated document access',logDetail:doc.name})
    setShareDoc(null);toast('Document access updated')
    await notify(updated.sharedWith.map(s=>s.userId),'Integration','Document shared — '+doc.name,'Open the repository to see your access.','#/documents')
  })
  const deleteDoc=()=>run(async()=>{
    await guardedRecord('documents',confirmDel.id,stores,(old,rows,write)=>{
      authorize(rows,old,'delete','document.delete')
      if(retentionProtected(old)||retentionRegistered(rows,'documents',old.id)) throw new Error('This document has an active retention designation. Review the approved records policy before deletion.')
      for(const id of fileIds(old))if(!fileReferenced(id,rows.documents.filter(d=>d.id!==old.id),rows.audits,rows))write('files',id,'delete')
      return null
    },{logAction:'Deleted document',logDetail:confirmDel.name})
    setConfirmDel(null);setPreview(null);toast('Document deleted')
  })
  const saveEdit=form=>run(async()=>{
    await guardedRecord('documents',editDoc.id,['users','rolePermissions'],(old,rows)=>{
      const actor=authorize(rows,old,'edit','document.upload')
      if(old.archivedAt)throw new Error('Restore the archived document before editing it.')
      if(actor.role==='coordinator'&&form.departmentId&&form.departmentId!==actor.departmentId)throw new Error('Choose your own department.')
      const metadata=recordMetadata(form);validateRetentionChange(old,metadata,actor)
      return {...old,...metadata,name:form.name.trim(),category:form.category,departmentId:form.departmentId||null,description:form.description,tags:form.tags.split(',').map(t=>t.trim()).filter(Boolean)}
    },{logAction:'Updated document',logDetail:form.name})
    setEditDoc(null);toast('Document details updated')
  })
  const setArchived=d=>run(async()=>{await guardedRecord('documents',d.id,['users','rolePermissions'],(old,rows)=>{const actor=authorize(rows,old,'delete','document.delete');return {...old,archivedAt:old.archivedAt?null:new Date().toISOString(),archivedBy:old.archivedAt?null:actor.id}},{logAction:d.archivedAt?'Restored archived document':'Archived document',logDetail:d.name});toast(d.archivedAt?'Document restored to active records':'Document archived; file and versions retained')})
  const openPreview=d=>setPreview({id:d.id,fileId:d.fileId,name:d.versions?.find(v=>v.fileId===d.fileId)?.name||d.name})

  return (
    <div>
      <PageHead
        title="Document Repository"
        sub={`${visible.length} documents · version-controlled, searchable and shareable`}
        actions={can('document.upload') ? <button className="btn btn-primary" onClick={() => setUploadOpen(true)}>+ Upload Document</button> : null}
      />

      <div className="grid grid-5 mb-3">
        {KINDS.map((k) => (
          <StatCard
            key={k}
            label={`${KIND_META[k].label} files`}
            value={visible.filter((d) => kindOf(d) === k).length}
            strip={KIND_META[k].color}
            onClick={() => setKindF(k)}
            foot="click to filter"
          />
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={[
          {
            key: 'name', label: 'Document', sortable: true,
            render: (d) => {
              const k = kindOf(d)
              return (
                <div className="flex" style={{ gap: 10 }}>
                  <span className="tag" style={{ background: KIND_META[k].soft, color: KIND_META[k].color, borderColor: 'transparent', fontWeight: 800 }}>{KIND_META[k].label}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="cell-strong ellipsis" style={{ maxWidth: 280 }} title={d.name}>{d.name}</div>
                    <div className="cell-sub">{d.category}{d.recordReference ? ' · '+d.recordReference : ''}{d.tags.length ? ` · ${d.tags.slice(0, 3).join(', ')}` : ''}</div>{d.physicalReference&&<div className="cell-sub">Location: {d.physicalReference}</div>}{(d.permanentRetention||d.retentionUntil)&&<div className="cell-sub">Retain: {d.permanentRetention?'Permanent':d.retentionUntil}</div>}{d.archivedAt&&<span className="tag">Archived</span>}
                  </div>
                </div>
              )
            }
          },
          { key: 'category', label: 'Category', sortable: true, render: (d) => <span className="small">{d.category}</span> },
          { key: 'departmentId', label: 'Department', sortable: true, sort: (d) => deptName(d.departmentId), exportValue: d=>d.departmentId?deptName(d.departmentId):'All', render: (d) => <span className="small">{d.departmentId ? deptName(d.departmentId) : <span className="muted">All</span>}</span> },
          { key: 'ownerName', label: 'Owner', sortable: true, render: (d) => <span className="small">{d.ownerName}</span> },
          {
            key: 'versions', label: 'Versions', num: true, sortable: true, sort: (d) => d.versions.length,
            render: (d) => (
              <span className="flex" style={{ gap: 6 }} title={d.versions.map((v) => `v${v.v} — ${v.by} — ${v.note}`).join('\n')}>
                <button className="btn btn-secondary btn-sm" title="View version history" onClick={e=>{e.stopPropagation();setHistory(d.id)}}>v{d.versions.length}</button>
                {allowed(d,'edit') && !d.archivedAt && (
                  <button
                    className="btn-icon" style={{ width: 24, height: 24, fontSize: 11 }} title="Upload new version"
                    onClick={e => {e.stopPropagation();setVersionDoc(d)}}
                  >⇧</button>
                )}
              </span>
            )
          },
          { key: 'size', label: 'Size', num: true, sortable: true, render: (d) => <span className="num small">{fmtBytes(d.size)}</span> },
          {
            key: 'sharedWith', label: 'Shared', num: true, sortable: true, sort: (d) => d.sharedWith.length,
            render: (d) => (
              <span className="flex" style={{ gap: 6 }}>
                {d.sharedWith.length
                  ? <span title={d.sharedWith.map((s) => `${s.name} (${s.permission})`).join(', ')}>{d.sharedWith.map((s, i) => <Avatar key={i} name={s.name} sm title={`${s.name} · ${s.permission}`} />)}</span>
                  : <span className="muted small">Private</span>}
              </span>
            )
          },
          { key: 'uploadedAt', label: 'Updated', sortable: true, sort: (d) => d.uploadedAt, render: (d) => <span className="small nowrap">{fmtDate(d.uploadedAt)}</span> },
          {
            key: '__actions', label: '', render: (d) => (
              <div className="row-actions">
                <button className="btn-icon" title="Preview" onClick={() => openPreview(d)}>👁</button>
                {allowed(d,'share') && <button className="btn-icon" title="Share" onClick={() => setShareDoc(d)}>↗</button>}
                {allowed(d,'edit') && !d.archivedAt && <button className="btn-icon" title="Edit details" onClick={() => setEditDoc(d)}>✎</button>}
                {allowed(d,'delete')&&<button className="btn btn-secondary btn-sm" disabled={busy} onClick={()=>setArchived(d)}>{d.archivedAt?'Restore':'Archive'}</button>}
                {allowed(d,'delete') && !retentionProtected(d) && <button className="btn-icon danger" title="Delete" onClick={() => setConfirmDel(d)}>🗑</button>}
              </div>
            )
          }
        ]}
        searchKeys={['name', 'category', 'ownerName','recordReference','physicalReference', (d) => d.tags.join(' '), (d) => deptName(d.departmentId)]}
        searchPlaceholder="Search documents, tags, owners…"
        filters={[
          { value: catF, onChange: setCatF, options: [{ value: 'all', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))] },
          { value: kindF, onChange: setKindF, options: [{ value: 'all', label: 'All file types' }, ...KINDS.map((k) => ({ value: k, label: KIND_META[k].label }))] },
          {value:archiveF,onChange:setArchiveF,options:[{value:'active',label:'Active records'},{value:'archived',label:'Archived records'},{value:'all',label:'All records'}]},
          { value: deptF, onChange: setDeptF, options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))] }
        ]}
        rowClick={openPreview}
        csvName="documents"
        emptyTitle="No documents match"
        emptySub="Adjust filters or upload a new document."
      />

      {/* preview */}
      {currentPreview && fileIds(currentPreview).includes(preview.fileId) && <FilePreviewModal readFile={readFile} open onClose={() => setPreview(null)} fileId={preview.fileId} name={preview.name} />}

      {currentHistory && !preview && <Modal open title={'Version history — '+currentHistory.name} onClose={()=>setHistory(null)}><div className="timeline">{[...currentHistory.versions].reverse().map(v=><div className="tl-item" key={v.fileId}><div className="tl-title">v{v.v} · {v.name||currentHistory.name}</div><div className="tl-meta">{v.by} · {fmtDateTime(v.uploadedAt)} · {v.note}</div><button className="btn btn-secondary btn-sm" onClick={()=>setPreview({id:currentHistory.id,fileId:v.fileId,name:v.name||currentHistory.name})}>Preview / download</button></div>)}</div></Modal>}
      {/* upload */}
      {uploadOpen && <UploadModal onClose={() => setUploadOpen(false)} onSave={upload} data={data} busy={busy} />}

      {/* version upload */}
      {versionDoc && <VersionModal doc={versionDoc} onClose={() => setVersionDoc(null)} onSave={uploadVersion} busy={busy} />}

      {/* share */}
      {shareDoc && <ShareModal doc={shareDoc} users={data.users} teams={data.teams||[]} onClose={()=>setShareDoc(null)} onSave={share} busy={busy}/>}


      {/* edit details */}
      {editDoc && <EditModal doc={editDoc} data={data} onClose={() => setEditDoc(null)} onSave={saveEdit} />}

      <ConfirmDialog
        open={!!confirmDel} onClose={() => setConfirmDel(null)}
        title="Delete document" danger confirmLabel="Delete"
        message={`Delete "${confirmDel ? confirmDel.name : ''}" and all its versions?`}
        onConfirm={deleteDoc}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ upload */
function UploadModal({ onClose, onSave, data, busy }) {
  const [f, setF] = useState({ name: '', file: null, category: 'Report', departmentId: '', description: '', tags: '' })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      open onClose={onClose} title="Upload Document"
      sub="Stored with version history in the repository"
      size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy||!f.file || !f.name.trim()} onClick={() => onSave(f)}>Upload</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>File <span className="req">*</span> · max {config.maxUploadMb} MiB</label>
          <input className="input" type="file" onChange={(e) => {
            const file = e.target.files && e.target.files[0]
            if (file) { set('file', file); if (!f.name) set('name', file.name) }
          }} />
          {f.file && <span className="help">{f.file.name} · {fmtBytes(f.file.size)}</span>}
        </div>
        <div className="field span-all">
          <label>Document name <span className="req">*</span></label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Category</label>
          <select className="select" value={f.category} onChange={(e) => set('category', e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Department (optional)</label>
          <select className="select" value={f.departmentId} onChange={(e) => set('departmentId', e.target.value)}>
            <option value="">All departments</option>
            {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field span-all">
          <label>Tags (comma separated)</label>
          <input className="input" value={f.tags} onChange={(e) => set('tags', e.target.value)} placeholder="e.g. tender, PWD, FY 2025-26" />
        </div>
        <div className="field span-all"><label>Record / file reference</label><input className="input" value={f.recordReference||''} onChange={e=>set('recordReference',e.target.value)} placeholder="File number, year or audit report reference"/></div>
        <div className="field span-all"><label>Physical record location</label><input className="input" value={f.physicalReference||''} onChange={e=>set('physicalReference',e.target.value)} placeholder="Record room, rack, shelf, file"/></div>
        <div className="field"><label>Retain until (optional)</label><input type="date" className="input" value={f.retentionUntil||''} disabled={!!f.permanentRetention} onChange={e=>set('retentionUntil',e.target.value)}/></div>
        <div className="field"><label><input type="checkbox" checked={!!f.permanentRetention} onChange={e=>set('permanentRetention',e.target.checked)}/> Permanent retention</label><span className="help">Use the department-approved retention policy.</span></div>
        <div className="field span-all">
          <label>Description</label>
          <textarea className="textarea wide" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="What this document contains and who should use it…" />
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ version upload */
function VersionModal({ doc, onClose, onSave, busy }) {
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  return (
    <Modal
      open onClose={onClose} title={`Upload New Version`} sub={`${doc.name} — current version v${doc.versions.length}`}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy||!file} onClick={() => onSave({ note, file })}>Upload v{doc.versions.length + 1}</button>
        </>
      }
    >
      <div className="field">
        <label>File <span className="req">*</span></label>
        <input className="input" type="file" onChange={(e) => setFile(e.target.files && e.target.files[0])} />
        {file && <span className="help">{file.name} · {fmtBytes(file.size)}</span>}
      </div>
      <div className="field mt-2">
        <label>Version note</label>
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={`e.g. Revised after review comments`} />
      </div>
      <SectionTitle>Version history</SectionTitle>
      <div className="timeline">
        {[...doc.versions].reverse().map((v) => (
          <div key={v.v} className="tl-item">
            <span className="tl-dot" />
            <div className="tl-title">v{v.v} — {v.note}</div>
            <div className="tl-meta">{v.by} · {fmtDateTime(v.uploadedAt)} · {fmtBytes(v.size)}</div>
          </div>
        ))}
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ edit */
function EditModal({ doc, data, onClose, onSave }) {
  const [f, setF] = useState({
    name: doc.name, category: doc.category, departmentId: doc.departmentId || '',
    description: doc.description, tags: doc.tags.join(', '), physicalReference:doc.physicalReference||'',recordReference:doc.recordReference||'',retentionUntil:doc.retentionUntil||'',permanentRetention:!!doc.permanentRetention
  })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      open onClose={onClose} title="Edit Document Details" sub={doc.name}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!f.name.trim()} onClick={() => onSave(f)}>Save</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Document name <span className="req">*</span></label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Category</label>
          <select className="select" value={f.category} onChange={(e) => set('category', e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Department</label>
          <select className="select" value={f.departmentId} onChange={(e) => set('departmentId', e.target.value)}>
            <option value="">All departments</option>
            {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field span-all">
          <label>Tags</label>
          <input className="input" value={f.tags} onChange={(e) => set('tags', e.target.value)} />
        </div>
        <div className="field span-all"><label>Record / file reference</label><input className="input" value={f.recordReference||''} onChange={e=>set('recordReference',e.target.value)} placeholder="File number, year or audit report reference"/></div>
        <div className="field span-all"><label>Physical record location</label><input className="input" value={f.physicalReference||''} onChange={e=>set('physicalReference',e.target.value)} placeholder="Record room, rack, shelf, file"/></div>
        <div className="field"><label>Retain until (optional)</label><input type="date" className="input" value={f.retentionUntil||''} disabled={!!f.permanentRetention} onChange={e=>set('retentionUntil',e.target.value)}/></div>
        <div className="field"><label><input type="checkbox" checked={!!f.permanentRetention} onChange={e=>set('permanentRetention',e.target.checked)}/> Permanent retention</label><span className="help">Use the department-approved retention policy.</span></div>
        <div className="field span-all">
          <label>Description</label>
          <textarea className="textarea wide" value={f.description} onChange={(e) => set('description', e.target.value)} />
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ share */
// ShareModal - pick members with the same browseable picker used for
// "Add team members" (search + role/team/department filters), then set
// per-member access. Only picked members are shared; removing a member
// revokes their access (None).
function ShareModal({doc,users,teams,onClose,onSave,busy}){
  const [grants,setGrants]=useState(()=>Object.fromEntries((doc.sharedWith||[]).filter(s=>['View','Edit'].includes(s.permission)).map(s=>[s.userId,s.permission])));
  const [showPicker,setShowPicker]=useState(false);
  const userById=(id)=>users.find(u=>u.id===id);
  const isActive=(id)=>{const u=userById(id);return !!u&&u.status==='Active';};
  const owner=doc.ownerId;
  const memberIds=Object.keys(grants);
  const setPerm=(id,perm)=>setGrants(g=>({...g,[id]:perm}));
  const removeMember=(id)=>setGrants(g=>{const n={...g};delete n[id];return n;});
  const onPicked=(ids)=>{
    setGrants(g=>{
      const next={};
      for(const id of ids){
        if(id===owner)continue;
        next[id]=g[id]||'View';
      }
      return next;
    });
  };
  const save=()=>{
    // only active users can receive access; anyone dropped counts as None
    const clean=Object.fromEntries(Object.entries(grants).filter(([id,p])=>id!==owner&&isActive(id)&&['View','Edit'].includes(p)));
    onSave(clean);
  };
  return <Modal open title={'Share '+doc.name} onClose={onClose} size="md" footer={<><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={save}>Save access</button></>}>
    <p className="muted small">View permits reading and downloading. Edit also permits revisions and details if the role allows upload. Members you don't add have no access; removing a member revokes access.</p>
    <div className="flex-between mb-2">
      <span className="small"><strong>{memberIds.length}</strong> member{memberIds.length===1?'':'s'} selected</span>
      <button type="button" className="btn btn-secondary btn-sm" onClick={()=>setShowPicker(true)}>+ Add members</button>
    </div>
    {memberIds.length===0
      ? <p className="muted small">No members selected — only you will have access. Use <strong>+ Add members</strong> to pick people, browsing by role, team, department or search.</p>
      : memberIds.map(id=>{
        const u=userById(id);
        return <div className="flex-between mt-2" key={id}>
          <span><Avatar name={u?u.name:id} color={u&&u.avatarColor} sm/> {u?u.name:id} {u&&u.status!=='Active'?'(Inactive)':''}</span>
          <span className="flex" style={{gap:6}}>
            <select aria-label={'Access for '+(u?u.name:id)} className="select" style={{width:130}} value={grants[id]||'View'} onChange={e=>setPerm(id,e.target.value)}>
              <option value="View">View</option>
              <option value="Edit">Edit</option>
            </select>
            <button type="button" className="btn-icon danger" title="Remove access" onClick={()=>removeMember(id)}>✕</button>
          </span>
        </div>;
      })}
    <UserPicker
      open={showPicker} onClose={()=>setShowPicker(false)}
      users={users.filter(u=>u.id!==owner)}
      teams={teams||[]}
      multi initialSelected={memberIds}
      title="Add members"
      noteTo="Browse by role, team or department, or search. Picked members get access; unpicked members have none."
      onDone={onPicked}
    />
  </Modal>
}

