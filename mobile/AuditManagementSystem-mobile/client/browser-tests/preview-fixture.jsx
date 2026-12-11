import React from 'react'
import { createRoot } from 'react-dom/client'
import { FilePreviewModal } from '../src/components/ui.jsx'
import { idb } from '../src/lib/db.js'
import { exportXLSX } from '../src/lib/exporters.js'

async function setup() {
  // Use the app's real XLSX output rather than a fake spreadsheet header.
  let workbook
  const createObjectURL = URL.createObjectURL
  const revokeObjectURL = URL.revokeObjectURL
  const click = HTMLAnchorElement.prototype.click
  try {
    URL.createObjectURL = blob => { workbook = blob; return 'blob:fixture' }
    URL.revokeObjectURL = () => {}
    HTMLAnchorElement.prototype.click = () => {}
    exportXLSX('fixture', [{Name:'Example',Amount:42}])
  } finally {
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL
    HTMLAnchorElement.prototype.click = click
  }
  const files = [
    ['word', 'report.doc', '<html><body><h1>Readable legacy report</h1><p><b>Bold text</b></p><script>parent.previewRan=true</script><img src="https://preview.invalid/image"><iframe src="https://preview.invalid/frame"></iframe><a href="https://preview.invalid/link" onclick="parent.previewRan=true">Link text</a></body></html>', 'application/msword'],
    ['html', 'active.html', '<script>parent.previewRan=true</script><p>HTML as text</p>', 'text/html'],
    ['docx', 'report.docx', new Uint8Array([80,75,3,4,0,0]), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['xlsx', 'table.xlsx', workbook, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['csv', 'table.csv', 'Name,Amount\r\n"Quoted, value",42', 'text/csv'],
    ['text', 'plain.txt', 'New selected content', 'text/plain']
  ]
  for (const [id,name,content,type] of files) await idb.put('files',{id,name,blob:new Blob([content],{type})})
  const root = createRoot(document.getElementById('root'))
  window.showPreview = id => {
    const [,name] = files.find(f => f[0] === id)
    root.render(React.createElement(FilePreviewModal,{open:true,onClose:()=>{},fileId:id,name}))
  }
}
setup().catch(error => { console.error(error); document.body.textContent = error.message })
