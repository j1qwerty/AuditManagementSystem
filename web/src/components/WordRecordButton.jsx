import {useData} from '../context/DataContext'
import {downloadDocx} from '../lib/auditDocx.js'
export default function WordRecordButton({title,blocks,label='Word (.docx)'}){
 const {toast}=useData()
 return <button className="btn btn-secondary btn-sm" onClick={()=>{try{downloadDocx(title,blocks());toast('Editable Word copy generated.')}catch(e){toast(e.message,'error')}}}>{label}</button>
}
