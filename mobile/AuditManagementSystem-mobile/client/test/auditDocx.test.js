import test from 'node:test'
import assert from 'node:assert/strict'
import {buildDocx,DOCX_MIME,docxFilename} from '../src/lib/auditDocx.js'
function unpack(bytes){
 const files={},buf=Buffer.from(bytes)
 let offset=0
 while(buf.readUInt32LE(offset)===0x04034b50){
  assert.equal(buf.readUInt16LE(offset+8),0)
  const length=buf.readUInt32LE(offset+18),nameLength=buf.readUInt16LE(offset+26),extra=buf.readUInt16LE(offset+28)
  const name=buf.subarray(offset+30,offset+30+nameLength).toString()
  const start=offset+30+nameLength+extra
  files[name]=buf.subarray(start,start+length).toString('utf8')
  offset=start+length
 }
 assert.equal(buf.readUInt32LE(offset),0x02014b50)
 return files
}
test('IMP-06: real editable OOXML package has headings, tables, Hindi fonts and page field',async()=>{
 const blob=buildDocx([{kind:'paragraph',style:'Title',text:'लेखा परीक्षा & audit'},{kind:'paragraph',text:'First\nSecond\tThird'},{kind:'table',rows:[['Para','Amount'],['II(A)-1',0],['II(B)-2','₹500']]}])
 assert.equal(blob.type,DOCX_MIME)
 const p=unpack(await blob.arrayBuffer())
 assert.deepEqual(Object.keys(p).sort(),['[Content_Types].xml','_rels/.rels','word/_rels/document.xml.rels','word/document.xml','word/footer1.xml','word/styles.xml'].sort())
 assert.match(p['[Content_Types].xml'],/wordprocessingml\.document\.main\+xml/)
 assert.match(p['word/document.xml'],/लेखा परीक्षा &amp; audit/)
 assert.match(p['word/document.xml'],/<w:tbl>/)
 assert.match(p['word/document.xml'],/<w:tblHeader\/>/)
 assert.match(p['word/document.xml'],/<w:br\/>/)
 assert.match(p['word/document.xml'],/<w:tab\/>/)
 assert.match(p['word/document.xml'],/>0<\/w:t>/)
 assert.match(p['word/styles.xml'],/w:cs="Mangal"/)
 assert.match(p['word/styles.xml'],/Times New Roman/)
 assert.match(p['word/document.xml'],/w:w="11906" w:h="16838"/)
 assert.match(p['word/footer1.xml'],/w:instr="PAGE"/)
 assert.doesNotMatch(p['word/document.xml'],/altChunk|<w:drawing/)
})
test('IMP-06: text remains literal; invalid XML characters and unsafe filename characters are removed',async()=>{
 const p=unpack(await buildDocx([{kind:'paragraph',text:'<script> & "\u0000\u0001\uD800'},{kind:'paragraph',text:'Audit',style:'"><script>'}]).arrayBuffer())
 assert.match(p['word/document.xml'],/&lt;script&gt; &amp; &quot;/)
 assert.doesNotMatch(p['word/document.xml'],/[\u0000\u0001\uD800]|<script>/)
 assert.equal(docxFilename('लेखा/परीक्षा.doc'),'लेखा_परीक्षा.docx')
 assert.equal(docxFilename(''),'audit-document.docx')
 assert.throws(()=>buildDocx([]),/no content/)
 assert.throws(()=>buildDocx([{kind:'html',text:'x'}]),/Unsupported/)
})
