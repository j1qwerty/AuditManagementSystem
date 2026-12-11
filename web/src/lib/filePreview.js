// Browser-only preview policy. Never render uploaded HTML as an active document.
// The inert template never enters the live DOM. Copy only formatting elements,
// with no event handlers, URLs, attributes or embedded resources.
const FORMATTING = new Set('p div span b strong i em u s strike h1 h2 h3 h4 h5 h6 br hr ul ol li table thead tbody tfoot tr th td blockquote pre code sup sub center'.split(' '))
const DISCARD = new Set('script style link meta base iframe frame frameset object embed applet img svg math video audio source picture form input button textarea select template noscript'.split(' '))

export function inertWordDocument(text) {
  const source = document.createElement('template')
  source.innerHTML = text
  const safe = document.createElement('div')
  function copy(node, target) {
    if (node.nodeType === Node.TEXT_NODE) {
      target.appendChild(document.createTextNode(node.textContent || ''))
      return
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return
    const tag = node.localName.toLowerCase()
    if (DISCARD.has(tag)) return
    const element = FORMATTING.has(tag) ? document.createElement(tag) : target
    if (element !== target) target.appendChild(element)
    for (const child of node.childNodes) copy(child, element)
  }
  for (const child of source.content.childNodes) copy(child, safe)
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><style>body{font:14px system-ui;color:#222;padding:16px;overflow-wrap:anywhere}table{border-collapse:collapse}th,td{border:1px solid #aaa;padding:5px}pre{white-space:pre-wrap}</style></head><body>' + safe.innerHTML + '</body></html>'
}

export async function classifyPreview(blob, name) {
  const type = (blob.type || '').toLowerCase().split(';')[0]
  const extension = String(name || '').toLowerCase().split('.').pop()
  const prefix = new Uint8Array(await blob.slice(0, 8).arrayBuffer())
  const zip = prefix[0] === 0x50 && prefix[1] === 0x4b
  const ole = prefix[0] === 0xd0 && prefix[1] === 0xcf && prefix[2] === 0x11 && prefix[3] === 0xe0
  if (zip || ole) return { kind: 'download' }
  if (/^(image\/(png|jpeg|gif|webp|bmp|avif|x-icon))$/.test(type)) return { kind: 'image' }
  if (type === 'application/pdf' && new TextDecoder().decode(prefix).startsWith('%PDF-')) return { kind: 'pdf' }
  if (type === 'text/csv' || type === 'application/csv' || (extension === 'csv' && (!type || type === 'application/octet-stream' || type === 'application/vnd.ms-excel' || type.startsWith('text/')))) return { kind: 'csv', text: await blob.text() }
  if (extension === 'doc' || type === 'application/msword') {
    const text = await blob.text()
    if (/^\s*(?:<!doctype\s+html|<html[\s>]|<body[\s>]|<p[\s>]|<div[\s>])/i.test(text)) return { kind: 'word', html: inertWordDocument(text) }
    return { kind: 'download' }
  }
  if (['docx','xls','xlsx'].includes(extension)) return { kind: 'download' }
  if (type.startsWith('text/') || type === 'application/json' || ['txt','md','log','json','html','htm','svg'].includes(extension)) return { kind: 'text', text: await blob.text() }
  return { kind: 'download' }
}
