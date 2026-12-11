// Editable, dependency-free OOXML documents. Only text and structured tables are
// accepted; no external relationships, HTML altChunks, macros or embedded scripts.
import {zipStore} from './exporters.js'
import {download} from './utils.js'
export const DOCX_MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PKG='http://schemas.openxmlformats.org/package/2006/relationships'
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const clean=value=>Array.from(String(value??'')).filter(ch=>{const n=ch.codePointAt(0);return n===9||n===10||n===13||n>=32&&n<=0xd7ff||n>=0xe000&&n<=0xfffd||n>=0x10000&&n<=0x10ffff}).join('')
const esc=value=>clean(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')
const fonts='<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Mangal" w:eastAsia="Mangal"/>'
const run=(value,bold=false)=>clean(value).replace(/\r\n?/g,'\n').split(/(\n|\t)/).map(text=>text==='\n'?'<w:r><w:br/></w:r>':text==='\t'?'<w:r><w:tab/></w:r>':text?'<w:r><w:rPr>'+fonts+(bold?'<w:b/><w:bCs/>':'')+(/[\u0900-\u097f]/u.test(text)?'<w:cs/>':'')+'</w:rPr><w:t xml:space="preserve">'+esc(text)+'</w:t></w:r>':'').join('')
const stylesAllowed=new Set(['Normal','Title','Heading1','Heading2','Heading3','TableText'])
const para=(text,style='Normal',bold=false)=>'<w:p><w:pPr><w:pStyle w:val="'+(stylesAllowed.has(style)?style:'Normal')+'"/></w:pPr>'+run(text,bold)+'</w:p>'
function table(rows,headerRows=1){
 const count=Math.max(0,...rows.map(r=>r.length));if(!count)return ''
 const width=Math.floor(9026/count),border=['top','left','bottom','right','insideH','insideV'].map(side=>'<w:'+side+' w:val="single" w:sz="4" w:color="000000"/>').join('')
 return '<w:tbl><w:tblPr><w:tblW w:w="9026" w:type="dxa"/><w:tblBorders>'+border+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+Array.from({length:count},()=>'<w:gridCol w:w="'+width+'"/>').join('')+'</w:tblGrid>'+rows.map((row,i)=>'<w:tr><w:trPr>'+(i<headerRows?'<w:tblHeader/>':'')+'</w:trPr>'+Array.from({length:count},(_,j)=>'<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/></w:tcPr>'+para(row[j]??'','TableText',i<headerRows)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>'
}
const style=(id,name,size,bold=false,heading=false,level=0)=>'<w:style w:type="paragraph" '+(id==='Normal'?'w:default="1" ':'')+'w:styleId="'+id+'"><w:name w:val="'+name+'"/>'+(id==='Normal'?'':'<w:basedOn w:val="Normal"/>')+'<w:pPr>'+(heading?'<w:keepNext/><w:keepLines/>':'')+'<w:spacing w:before="'+(heading?160:0)+'" w:after="'+(id==='TableText'?50:100)+'" w:line="276" w:lineRule="auto"/>'+(id==='Title'?'<w:jc w:val="center"/>':'')+(heading&&id!=='Title'?'<w:outlineLvl w:val="'+level+'"/>':'')+'</w:pPr><w:rPr>'+fonts+(bold?'<w:b/><w:bCs/>':'')+'<w:color w:val="000000"/><w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/><w:lang w:val="en-IN" w:bidi="hi-IN"/></w:rPr></w:style>'
export function buildDocx(blocks){
 if(!Array.isArray(blocks)||!blocks.length)throw Error('Document has no content.')
 const body=blocks.map(b=>{if(b.kind==='table')return table(b.rows,b.headerRows??1);if(b.kind==='paragraph')return para(b.text,b.style,b.bold);throw Error('Unsupported document block.')}).join('')
 const parts={
  '[Content_Types].xml':XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
  '_rels/.rels':XML+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':XML+'<w:document xmlns:w="'+NS+'" xmlns:r="'+REL+'"><w:body>'+body+'<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>',
  'word/_rels/document.xml.rels':XML+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/styles" Target="styles.xml"/><Relationship Id="rId2" Type="'+REL+'/footer" Target="footer1.xml"/></Relationships>',
  'word/styles.xml':XML+'<w:styles xmlns:w="'+NS+'">'+style('Normal','Normal',24)+style('Title','Title',32,true,true)+style('Heading1','heading 1',28,true,true,0)+style('Heading2','heading 2',26,true,true,1)+style('Heading3','heading 3',24,true,true,2)+style('TableText','Table Text',22)+'</w:styles>',
  'word/footer1.xml':XML+'<w:ftr xmlns:w="'+NS+'"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr="PAGE"><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>'
 }
 const enc=new TextEncoder()
 return new Blob([zipStore(Object.entries(parts).map(([name,value])=>({name,data:enc.encode(value)})))],{type:DOCX_MIME})
}
export function docxFilename(title){
 return (String(title??'').replace(/\.docx?$/i,'').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').replace(/[. ]+$/,'').trim().slice(0,140)||'audit-document')+'.docx'
}
export function downloadDocx(title,blocks){download(buildDocx(blocks),docxFilename(title))}

// Existing reportBody is an escaped application-generated HTML projection.
// Parse it in an inert document; export text only, never HTML or external assets.
export function reportHtmlBlocks(html){
 const doc=new DOMParser().parseFromString(String(html),'text/html')
 const blocks=[]
 const textOf=node=>node.nodeType===3?node.textContent:node.nodeName==='BR'?'\n':['SCRIPT','STYLE','IFRAME','OBJECT','IMG'].includes(node.nodeName)?'':Array.from(node.childNodes).map(textOf).join('')
 const push=(text,style='Normal')=>{if(text.trim())blocks.push({kind:'paragraph',text:text.trim(),style})}
 const visit=node=>{
  if(node.nodeType===3){push(node.textContent);return}
  if(node.nodeType!==1)return
  const tag=node.tagName
  if(['SCRIPT','STYLE','IFRAME','OBJECT','IMG'].includes(tag))return
  if(tag==='TABLE'){
   const rows=Array.from(node.rows).map(row=>Array.from(row.cells).map(cell=>textOf(cell)))
   if(rows.length)blocks.push({kind:'table',rows,headerRows:node.tHead?.rows.length||0})
   return
  }
  if(/^H[1-6]$/.test(tag)){push(textOf(node),tag==='H1'?'Title':tag==='H2'?'Heading1':tag==='H3'?'Heading2':'Heading3');return}
  if(['P','LI'].includes(tag)){push(textOf(node));return}
  if(!Array.from(node.children).some(child=>['DIV','P','H1','H2','H3','H4','H5','H6','TABLE','UL','OL','LI'].includes(child.tagName))){push(textOf(node));return}
  for(const child of node.childNodes)visit(child)
 }
 for(const child of doc.body.childNodes)visit(child)
 return blocks
}
export function downloadReportDocx(title,html){downloadDocx(title,reportHtmlBlocks(html))}

// A completion bundle contains editable Word files, never raw evidence or a new issuance.
export async function buildDocxBundle(documents){
 if(!Array.isArray(documents)||!documents.length)throw Error('No documents available for this bundle.')
 const entries=await Promise.all(documents.map(async(d,i)=>({name:String(i+1).padStart(2,'0')+' - '+docxFilename(d.title),data:new Uint8Array(await buildDocx(d.blocks).arrayBuffer())})))
 return new Blob([zipStore(entries)],{type:'application/zip'})
}
