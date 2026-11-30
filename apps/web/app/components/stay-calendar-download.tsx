'use client';
import {useEffect,useRef,useState} from 'react';
import {stayCalendar} from '../../lib/stay-calendar';
import type {StayLookupAuth} from '../../lib/stay-lookup';
import type {StayConfirmationSheet} from '../../lib/stay-print';
export function StayCalendarDownload({auth,status,en=false}:{auth:StayLookupAuth;status:string;en?:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),controller=useRef<AbortController|null>(null),running=useRef(false);
 useEffect(()=>()=>controller.current?.abort(),[auth]);
 if(!['CONFIRMED','CHECKED_IN'].includes(status))return null;
 return <div className="stay-calendar-download"><button type="button" className="outline-button" disabled={busy} onClick={async()=>{
  if(running.current)return;running.current=true;setBusy(true);setError('');const active=new AbortController();controller.current=active;
  try{
   const response=await fetch('/api/v1/stays/confirmation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(auth),cache:'no-store',signal:AbortSignal.any([active.signal,AbortSignal.timeout(30000)])});
   if(!response.ok)throw new Error();const sheet:StayConfirmationSheet=await response.json();if(active.signal.aborted)return;
   if(sheet.code!==auth.code)throw new Error();const file=stayCalendar(sheet,en),url=URL.createObjectURL(new Blob([file.content],{type:'text/calendar;charset=utf-8'})),link=document.createElement('a');
   try{link.href=url;link.download=file.filename;document.body.appendChild(link);link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }catch{if(!active.signal.aborted)setError(en?'Could not download a current stay confirmation. Refresh the booking status and try again.':'Không tải được lịch từ xác nhận mới nhất. Cập nhật trạng thái đơn rồi thử lại.');}finally{running.current=false;if(!active.signal.aborted)setBusy(false);}
 }}>{busy?(en?'Checking…':'Đang kiểm tra…'):(en?'Add stay to calendar':'Thêm lịch lưu trú')}</button><small>{en?'Download an .ics file to import into your calendar. Saved events do not update automatically.':'Tải file .ics để thêm vào ứng dụng lịch. Lịch đã lưu không tự cập nhật khi đơn thay đổi.'}</small>{error&&<p role="alert" className="stay-error">{error}</p>}</div>;
}
