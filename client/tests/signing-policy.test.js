import test from 'node:test'
import assert from 'node:assert/strict'
import {reportSigningState} from '../src/lib/digitalSignature.js'
test('v2 signature covers immutable issue but not receipt updates; legacy v1 unchanged',()=>{const r={id:'r',version:1,status:'Final',issuedById:'u',snapshot:{version:1},signingFormat:'AMS-report-signature-v2',revision:1,dispatch:{number:'1',receipts:[]}};const s=reportSigningState(r);assert.equal(s,reportSigningState({...r,revision:2,dispatch:{...r.dispatch,receipts:[{userId:'o',receivedAt:'date'}]}}));assert.notEqual(s,reportSigningState({...r,dispatch:{...r.dispatch,number:'2'}}));const old={...r,signingFormat:undefined};assert.notEqual(reportSigningState(old),reportSigningState({...old,revision:2}))})
