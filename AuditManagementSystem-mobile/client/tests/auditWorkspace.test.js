import test from 'node:test'
import assert from 'node:assert/strict'
import {workspaceGroups,workspaceLeaf} from '../src/lib/auditWorkspace.js'
const office=['overview','requests','findings','observations']
const internal=[...office,'checklist','evidence','workpapers','review','reports','discussion']
test('grouped audit workspace preserves stable leaf links and office restrictions',()=>{
 assert.deepEqual(workspaceGroups(internal).map(g=>g.label),['Overview','Fieldwork','Evidence','Findings & Objections','Review','Reports','Activity'])
 assert.deepEqual(workspaceGroups(office).map(g=>g.label),['Overview','Fieldwork','Findings & Objections'])
 for(const key of internal)assert.equal(workspaceLeaf(key,internal),key)
 for(const key of ['checklist','evidence','workpapers','review','reports','discussion','activity'])assert.equal(workspaceLeaf(key,office),'overview')
 assert.equal(workspaceLeaf('fieldwork',office),'requests')
 assert.equal(workspaceLeaf('corrective-actions',office),'observations')
 assert.equal(workspaceLeaf('findings-group',office),'findings')
})
