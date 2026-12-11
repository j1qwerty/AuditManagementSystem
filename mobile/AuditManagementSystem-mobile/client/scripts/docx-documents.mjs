// Deterministic native OOXML documentation generator; no dependencies.
export function wordKit(landscape=false){
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const r='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const p='http://schemas.openxmlformats.org/package/2006/relationships';
 const esc=s=>String(s??'').replace(/[🧭🗓📋🔔👁💬]/gu,'').replace(/\uFE0F/g,'').replace(/—/g,'; ').replace(/…/g,'...').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const run=(s,bold=false)=>'<w:r>'+(bold?'<w:rPr><w:b/></w:rPr>':'')+'<w:t xml:space="preserve">'+esc(s)+'</w:t></w:r>';
 const para=(s,style='Normal',options={})=>'<w:p><w:pPr><w:pStyle w:val="'+style+'"/>'+(options.page?'<w:pageBreakBefore/>':'')+(options.keep?'<w:keepNext/>':'')+'</w:pPr>'+(options.bookmark?'<w:bookmarkStart w:id="'+options.bookmark.id+'" w:name="'+options.bookmark.name+'"/>':'')+run(s)+(options.bookmark?'<w:bookmarkEnd w:id="'+options.bookmark.id+'"/>':'')+'</w:p>';
 const link=(s,name)=>'<w:p><w:pPr><w:pStyle w:val="Contents"/></w:pPr><w:hyperlink w:anchor="'+name+'" w:history="1">'+run(s)+'</w:hyperlink></w:p>';
 const table=(rows,widths,header=true)=>{
   const row=(cells,i)=>'<w:tr><w:trPr><w:cantSplit/>'+(header&&i===0?'<w:tblHeader/>':'')+'</w:trPr>'+cells.map((c,j)=>'<w:tc><w:tcPr><w:tcW w:w="'+widths[j]+'" w:type="dxa"/><w:vAlign w:val="top"/>'+(header&&i===0?'<w:shd w:val="clear" w:fill="E7EBF0"/>':'')+'</w:tcPr><w:p><w:pPr><w:pStyle w:val="TableText"/></w:pPr>'+run(c,header&&i===0)+'</w:p></w:tc>').join('')+'</w:tr>';
   return '<w:tbl><w:tblPr><w:tblW w:w="'+widths.reduce((a,b)=>a+b,0)+'" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(t=>'<w:'+t+' w:val="single" w:sz="4" w:color="CDD2D9"/>').join('')+'</w:tblBorders><w:tblCellMar><w:top w:w="72" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="72" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+widths.map(v=>'<w:gridCol w:w="'+v+'"/>').join('')+'</w:tblGrid>'+rows.map(row).join('')+'</w:tbl>';
 };
 const sz=landscape?20:21;
 const style=(id,name,size,bold,color,before,after,line=246,keep=false,level=null)=>'<w:style w:type="paragraph" w:styleId="'+id+'"><w:name w:val="'+name+'"/>'+(id==='Normal'?'<w:qFormat/>':'<w:basedOn w:val="Normal"/>')+'<w:pPr>'+(keep?'<w:keepNext/>':'')+(level!==null?'<w:outlineLvl w:val="'+level+'"/>':'')+'<w:spacing w:before="'+before+'" w:after="'+after+'" w:line="'+line+'" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'+(bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr></w:style>';
 const styles=xml+'<w:styles xmlns:w="'+w+'">'+style('Normal','Normal',sz,false,'222222',0,100)+style('Title','Title',34,true,'222222',0,120,252,true)+style('Subtitle','Subtitle',23,false,'444444',0,140,246,true)+style('Heading1','heading 1',28,true,'222222',180,100,252,true,0)+style('Heading2','heading 2',24,true,'222222',160,90,252,true,1)+style('Heading3','heading 3',22,true,'222222',120,60,246,true,2)+style('TableText','Table text',landscape?19:20,false,'222222',0,0,242)+style('Small','Small',18,false,'444444',0,80,240)+style('Contents','Contents',20,false,'253D57',0,55,240)+style('Tip','Tip',20,false,'444444',0,80,242)+'</w:styles>';
 const field='<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>';
 const footer=xml+'<w:ftr xmlns:w="'+w+'"><w:p><w:pPr><w:jc w:val="right"/><w:spacing w:after="0"/></w:pPr><w:r><w:rPr><w:sz w:val="18"/><w:color w:val="555555"/></w:rPr><w:t xml:space="preserve">Audit Management System | V-0.3 | Page </w:t></w:r>'+field+'</w:p></w:ftr>';
 const zipParts=parts=>{
   const encode=s=>Uint8Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0));
   const crc32=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0};
   const zip=[],central=[];const put=(a,v,n)=>{for(let i=0;i<n;i++)a.push((v>>>(8*i))&255)};
   for(const [name,value] of Object.entries(parts)){const n=encode(name),v=encode(value),crc=crc32(v),offset=zip.length;for(const [x,k] of [[0x04034b50,4],[20,2],[0x800,2],[0,2],[0,2],[33,2],[crc,4],[v.length,4],[v.length,4],[n.length,2],[0,2]])put(zip,x,k);zip.push(...n);for(const b of v)zip.push(b);for(const [x,k] of [[0x02014b50,4],[20,2],[20,2],[0x800,2],[0,2],[0,2],[33,2],[crc,4],[v.length,4],[v.length,4],[n.length,2],[0,2],[0,2],[0,2],[0,2],[0,4],[offset,4]])put(central,x,k);central.push(...n)}
   const offset=zip.length;zip.push(...central);for(const [x,k] of [[0x06054b50,4],[0,2],[0,2],[Object.keys(parts).length,2],[Object.keys(parts).length,2],[central.length,4],[offset,4],[0,2]])put(zip,x,k);
   return Uint8Array.from(zip);
 };
 const docx=body=>{
   const document=xml+'<w:document xmlns:w="'+w+'" xmlns:r="'+r+'"><w:body>'+body.join('')+'<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="'+(landscape?16838:11906)+'" w:h="'+(landscape?11906:16838)+'"'+(landscape?' w:orient="landscape"':'')+'/><w:pgMar w:top="'+(landscape?720:950)+'" w:right="'+(landscape?720:1000)+'" w:bottom="'+(landscape?860:950)+'" w:left="'+(landscape?720:1000)+'" w:header="350" w:footer="380" w:gutter="0"/></w:sectPr></w:body></w:document>';
   return zipParts({
    '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
    '_rels/.rels':xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+r+'/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':document,
    'word/_rels/document.xml.rels':xml+'<Relationships xmlns="'+p+'"><Relationship Id="rId1" Type="'+r+'/styles" Target="styles.xml"/><Relationship Id="rId2" Type="'+r+'/footer" Target="footer1.xml"/></Relationships>',
    'word/styles.xml':styles,'word/footer1.xml':footer
   });
 };
 return {para,link,table,docx};
}

export function generateGuide(PAGES,FLOWS,GUIDE_ROLES){
 const {para,link,docx}=wordKit(false);
 const labels={navigate:'Navigate',action:'Perform',observe:'Check',switch:'Switch role',info:'Note'};
 const body=[para('Audit Management System','Title'),para('Project guide and workflow manual | V-0.3','Subtitle'),para('Frontend prototype | Page reference, role access and step-by-step demonstrations'),para('Contents','Heading1')];
 PAGES.forEach((g,i)=>body.push(link(g.group,'group'+i)));
 body.push(link('Roles','roles'),link('Workflow documents','flows'));
 FLOWS.forEach((f,i)=>body.push(link((i+1)+'. '+f.title,'flow'+i)));
 body.push(para('Start here','Heading1',{page:true}),para('Use the Project Guide in the application. Demo and Demo all workflows operate on a separate sample workspace. The written orientation is manual. For connected client testing use Audit_Management_System_Test_Scenarios_V0.3.docx. Production identity, external email, finance interfaces, cross-device synchronization, trusted certificates and approved retention schedules are not implemented.'),para('Pages and modules','Heading1'));
 PAGES.forEach((g,i)=>{body.push(para(g.group,'Heading2',{bookmark:{id:i+1,name:'group'+i}}));for(const item of g.items)body.push(para(item.name,'Heading3'),para(item.desc))});
 body.push(para('Roles','Heading1',{bookmark:{id:50,name:'roles'}}));
 const descriptions={admin:'Workspace administration, users, permissions, department/unit setup, backup and authorised review; not automatically a statutory authority.',director:'Oversight and final report issuance/closure. Must differ from report approver. Independent state forwarding uses a separate reviewed Director-role appointment.',cao:'Audit planning, teams, quality review, report templates, independent verification and approvals.',senior:'Assigned audit fieldwork, findings, work papers, study drafting, report drafting and submission.',junior:'Assigned fieldwork and permitted collaboration.',coordinator:'Exact-office released findings and compliance responses; no independent approval of own response.'};
 for(const [key,name] of Object.entries(GUIDE_ROLES))body.push(para(name,'Heading3'),para(descriptions[key]));
 body.push(para('Workflow documents','Heading1',{bookmark:{id:51,name:'flows'}}),para('Each workflow is role-specific. All interactive demos use fictional sample records. Switch roles as instructed. The scenario manual adds connected manual cases, including alternatives and negatives; it does not add executable demos.'));
 FLOWS.forEach((f,i)=>{body.push(para((i+1)+'. '+f.title,'Heading2',{bookmark:{id:100+i,name:'flow'+i}}),para(f.intro),para(f.about),para('Roles: '+f.roles.map(x=>GUIDE_ROLES[x]||x).join(', ')),para('Before you start: '+f.prereq),para('Estimated manual duration: '+f.duration));f.steps.forEach((s,n)=>{body.push(para((n+1)+'. '+(labels[s.t]||'Note')+' | '+s.text));if(s.tip)body.push(para('Tip: '+s.tip,'Tip'))})});
 const md=['# Audit Management System: project guide','','V-0.3 | For connected role-flow tests see [test scenarios](../Audit_Management_System_Test_Scenarios_V0.3.md) and [Word manual](../Audit_Management_System_Test_Scenarios_V0.3.docx).','','## Contents','',...PAGES.map(g=>'- '+g.group),'- Roles','- Workflows','',...PAGES.flatMap(g=>['## '+g.group,'',...g.items.flatMap(i=>['### '+i.name,'',i.desc,''])]),'## Roles','',...Object.entries(GUIDE_ROLES).flatMap(([k,n])=>['### '+n,'',descriptions[k],'']),'## Workflows','',...FLOWS.flatMap(f=>['### '+f.title,'',f.intro,'',f.about,'','Roles: '+f.roles.map(x=>GUIDE_ROLES[x]||x).join(', '),'','Before you start: '+f.prereq,'',...f.steps.map((s,i)=>(i+1)+'. '+s.text+(s.tip?' (Tip: '+s.tip+')':'')),''])].join('\n');
 return {bytes:docx(body),md};
}

export function generateScenarios(source){
 const {para,link,table,docx}=wordKit(true);
 const cleanMd=s=>String(s??'').replace(/\*\*(.+?)\*\*/g,'$1').replace(/`([^`]+)`/g,'$1');
 const sections=source.trim().split(/\n(?=## )/);
 const scenarioSections=sections.filter(s=>/^## S\d+ \|/.test(s));
 const ids=scenarioSections.map(s=>s.match(/^## (S\d+)/)[1]);
 if(ids.length!==25||ids.some((id,i)=>id!=='S'+String(i+1).padStart(2,'0')))throw Error('Expected 25 sequential scenarios.');
 const cells=line=>line.trim().slice(1,-1).split(' | ').map(c=>cleanMd(c.trim()));
 const parseBlock=(section,widths)=>{
  const lines=section.split('\n'),out=[];let rows=[];
  const flush=()=>{if(rows.length){if(rows.some(r=>r.length!==widths.length))throw Error('Malformed table in '+lines[0]);out.push(table(rows,widths));rows=[]}};
  for(const line of lines.slice(1)){if(!line.trim())continue;if(line.startsWith('| ')){const values=cells(line);if(values.every(c=>/^:?-{3,}:?$/.test(c)))continue;rows.push(values);continue}flush();if(line.startsWith('### ')){out.push(para(cleanMd(line.slice(4)),'Heading2'));continue}out.push(para(cleanMd(line),line.startsWith('Sources:')?'Small':'Normal'))}
  flush();return out;
 };
 const setup=sections.find(s=>s.startsWith('## Demonstration setup'));
 const journey=sections.find(s=>s.startsWith('## End-to-end user journey'));
 const contract=sections.find(s=>s.startsWith('## Local application contract'));
 const final=sections.find(s=>s.startsWith('## Final UAT'));
 const appendix=sections.find(s=>s.startsWith('## Appendix'));
 const intro=sections[0].split('\n');
 const body=[para('Audit Management System','Title'),para('Test scenarios and client demonstration | V-0.3','Subtitle'),para(intro[1],'Small'),para(cleanMd(intro[2])),para('Demonstration setup and role map','Heading1'),...parseBlock(setup,[5600,9700])];
 if(journey)body.push(para('End-to-end user journey and action map','Heading1',{page:true}),...parseBlock(journey,[2200,2700,6200,4200]));
 body.push(para('Contents and application contract','Heading1',{page:true}),para(cleanMd(contract.split('\n').slice(1).join(' '))));
 const titles=scenarioSections.map(s=>s.split('\n')[0].slice(3));
 const contents=[['Scenario','Scenario']];for(let i=0;i<13;i++)contents.push([titles[i]||'',titles[i+13]||'']);
 body.push(table(contents,[7650,7650]),para('Use the numbered sections in Word navigation. Final sections: UAT coverage and local route/store index.','Small'));
 scenarioSections.forEach((s,i)=>{const lines=s.split('\n');body.push(para(lines[0].slice(3),'Heading1',{page:true,bookmark:{id:i+1,name:ids[i]}}),...parseBlock(s,[650,1700,3280,3010,3150,3510]))});
 body.push(para('Final UAT coverage and handoff','Heading1',{page:true}),...parseBlock(final,[15300]));
 body.push(para('Appendix | Application routes and local stores','Heading1',{page:true}),...parseBlock(appendix,[4350,2100,8850]));
 return docx(body);
}
