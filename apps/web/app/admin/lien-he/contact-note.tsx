'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {adminApi} from '../shared/admin-api';
import {useUnsavedChanges} from '../shared/admin-frame';
export type ContactStaffNote={text:string;version:number;updatedAt:string};
export function ContactNote({id,subject,note,onSaved,onClose}:{id:string;subject:string;note?:ContactStaffNote;onSaved:(note:ContactStaffNote)=>void;onClose:()=>void}){
 const [text,setText]=useState(note?.text||''),[busy,setBusy]=useState(false),[error,setError]=useState(''),dialog=useRef<HTMLDialogElement>(null),title=useId(),dirty=text!==(note?.text||'');
 useUnsavedChanges(dirty);
 useEffect(()=>{const modal=dialog.current;modal?.showModal();return()=>{modal?.close();};},[]);
 function close(){if(busy)return;if(dirty&&!window.confirm('Bỏ ghi chú đang sửa chưa lưu?'))return;onClose();}
 return <dialog ref={dialog} className="contact-note-dialog" aria-labelledby={title} onCancel={event=>{event.preventDefault();close();}}><form onSubmit={async event=>{event.preventDefault();if(busy||!dirty)return;setBusy(true);setError('');try{const result=await adminApi('contact-requests/'+id+'/note',{text,version:note?.version||0});onSaved(result.note);}catch(cause){setError((cause as Error).message);}finally{setBusy(false);}}}>
 <header><div><h2 id={title}>Ghi chú nội bộ</h2><p>{subject}</p></div><button type="button" className="outline-button" disabled={busy} onClick={close}>Đóng</button></header>
 <p className="admin-hint">Chỉ dùng trong admin, không gửi email hoặc hiện cho khách.</p><label>Nội dung ghi chú<textarea autoFocus rows={7} maxLength={2000} value={text} disabled={busy} onChange={event=>{setText(event.target.value);setError('');}} placeholder="Đã tư vấn gì, cần liên hệ lại khi nào…"/></label><small>{text.length}/2000{note?.updatedAt?' · Lưu lần cuối '+new Date(note.updatedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):''}</small>
 {error&&<p className="admin-error" role="alert">{error}</p>}<footer><span>{dirty?'Có thay đổi chưa lưu':'Đã lưu'}</span><button className="button" disabled={busy||!dirty}>{busy?'Đang lưu…':'Lưu ghi chú'}</button></footer></form></dialog>;
}
