'use client';
import {useEffect,useState} from 'react';
import {adminApi} from '../shared/admin-api';

type Activity={code:string;createdAt:string;data:{id:string;label:string;actor:string;createdAt:string}[];total:number;page:number;pageSize:number};
export function StayActivity({bookingId,version}:{bookingId:string;version:number}){
 const [open,setOpen]=useState(false),[page,setPage]=useState(1),[reload,setReload]=useState(0),[loaded,setLoaded]=useState<{key:string;value:Activity}>(),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const key=JSON.stringify({bookingId,version,page,reload}),result=loaded?.key===key?loaded.value:undefined;
 useEffect(()=>{
  if(!open)return;let active=true;setBusy(true);setError('');
  adminApi('stays/bookings/'+encodeURIComponent(bookingId)+'/activity?page='+page).then(value=>{if(active)setLoaded({key,value});}).catch(e=>{if(active)setError((e as Error).message);}).finally(()=>{if(active)setBusy(false);});
  return()=>{active=false;};
 },[open,key]);
 const date=(value:string)=>new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
 return <details className="stay-activity" onToggle={e=>setOpen(e.currentTarget.open)}><summary>Nhật ký xử lý</summary>{open&&<div><div className="stay-activity-heading"><p className="admin-hint">Thao tác quản trị và ghi thu đã được ghi nhận. Nhật ký cũ chỉ hiển thị thông tin có sẵn.</p><button type="button" className="outline-button" disabled={busy} onClick={()=>setReload(v=>v+1)}>Làm mới nhật ký</button></div>{busy&&<p role="status">Đang tải nhật ký…</p>}{error&&<p className="admin-error" role="alert">{error}</p>}{result&&<><p className="stay-activity-created">Tiếp nhận đơn <strong>{result.code}</strong> · {date(result.createdAt)}</p>{result.data.length?<div className="stay-activity-table"><table aria-label="Nhật ký xử lý đơn phòng"><thead><tr><th>Thời gian (Việt Nam)</th><th>Thao tác</th><th>Người xử lý</th></tr></thead><tbody>{result.data.map(row=><tr key={row.id}><td data-label="Thời gian"><time dateTime={row.createdAt}>{date(row.createdAt)}</time></td><td data-label="Thao tác">{row.label}</td><td data-label="Người xử lý">{row.actor}</td></tr>)}</tbody></table></div>:<p>Chưa có thao tác xử lý hoặc ghi thu.</p>}<div className="stay-pagination"><button type="button" className="outline-button" disabled={busy||result.page<=1} onClick={()=>setPage(result.page-1)}>← Mới hơn</button><span>{result.total} thao tác · Trang {result.page}/{Math.max(1,Math.ceil(result.total/result.pageSize))}</span><button type="button" className="outline-button" disabled={busy||result.page*result.pageSize>=result.total} onClick={()=>setPage(result.page+1)}>Cũ hơn →</button></div></>}</div>}</details>;
}
