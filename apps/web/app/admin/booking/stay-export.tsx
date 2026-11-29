'use client';
import {useRef,useState} from 'react';
import {adminApi} from '../shared/admin-api';
import type {WorkMode} from './stay-worklist';

export function StayExport({filters,disabled}:{filters:{q:string;status?:string;mode:WorkMode;day:string;hotelId?:string};disabled:boolean}){
 const [finance,setFinance]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const running=useRef(false);
 async function download(){
  if(running.current)return;running.current=true;setBusy(true);setError('');setNotice('');
  try{
   const result=await adminApi('stays/bookings/export',{...filters,includeFinance:finance});
   const url=URL.createObjectURL(new Blob([result.csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');
   try{link.href=url;link.download=result.filename;document.body.appendChild(link);link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
   setNotice('Đã tạo file '+result.count+' đơn phòng.');
  }catch(e){setError((e as Error).message);}finally{running.current=false;setBusy(false);}
 }
 return <section className="stay-export" aria-label="Xuất danh sách đơn phòng"><div><p className="admin-hint">Xuất tất cả đơn khớp bộ lọc đã áp dụng, không chỉ trang đang xem.</p><label className="checkbox-label"><input type="checkbox" checked={finance} disabled={busy||disabled} onChange={e=>setFinance(e.target.checked)}/> Kèm giá vốn và lãi gộp dự kiến</label></div><button type="button" className="outline-button" disabled={busy||disabled} onClick={()=>void download()}>{busy?'Đang tạo file…':'↓ Xuất CSV (Excel)'}</button>{error&&<p className="admin-error" role="alert">{error}</p>}{notice&&<p className="admin-success" role="status">{notice}</p>}</section>;
}
