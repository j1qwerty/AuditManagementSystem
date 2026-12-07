// Keep leaf keys stable for saved tabs, links, and audience boundaries.
export function workspaceGroups(allowed) {
 const specs=[
 ['overview','Overview',['overview']],
 ['fieldwork','Fieldwork',['checklist','requests','workpapers']],
 ['evidence','Evidence',['evidence']],
 ['findings-group','Findings & Objections',['findings','observations']],
 ['review','Review',['review']],
 ['reports','Reports',['reports']],
 ['activity','Activity',['discussion']]
 ]
 return specs.map(([key,label,leaves])=>({key,label,leaves:leaves.filter(leaf=>allowed.includes(leaf))})).filter(g=>g.leaves.length)
}
export function workspaceLeaf(requested,allowed) {
 const aliases={'corrective-actions':'observations',activity:'discussion'}
 const leaf=aliases[requested]||requested
 if(allowed.includes(leaf))return leaf
 return workspaceGroups(allowed).find(g=>g.key===requested)?.leaves[0]||'overview'
}
