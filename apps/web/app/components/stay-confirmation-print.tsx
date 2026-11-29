'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {adminApi} from '../admin/shared/admin-api';
import {installStayPrintPrivacy,type StayConfirmationSheet} from '../../lib/stay-print';
import {StayConfirmationDocument} from './stay-confirmation-document';
import './stay-confirmation-print.css';

export function StayConfirmationPrint({bookingId,auth,status,en=false}:{bookingId?:string;auth?:{code:string;accessKey?:string;email?:string};status:string;en?:boolean}){
 const [sheet,setSheet]=useState<StayConfirmationSheet|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[english,setEnglish]=useState(en);
 const dialog=useRef<HTMLDialogElement>(null),running=useRef(false),privacy=useRef<ReturnType<typeof installStayPrintPrivacy>|null>(null);
 const t=(vi:string,eng:string)=>en?eng:vi,eligible=['CONFIRMED','CHECKED_IN','COMPLETED'].includes(status);
 async function fetchSheet():Promise<StayConfirmationSheet>{
  if(bookingId)return adminApi('stays/bookings/'+encodeURIComponent(bookingId)+'/confirmation');
  const response=await fetch('/api/v1/stays/confirmation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(auth),cache:'no-store',signal:AbortSignal.timeout(30000)}),data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw new Error(en?'The latest confirmation could not be loaded. Refresh the booking status and try again.':data?.message||'Không tải được xác nhận mới nhất. Cập nhật trạng thái và thử lại.');
  return data;
 }
 useEffect(()=>{if(!sheet)return;const node=dialog.current,previous=document.activeElement as HTMLElement|null;if(!node)return;const overflow=document.body.style.overflow;node.showModal();document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=overflow;previous?.focus();};},[!!sheet]);
 useEffect(()=>{if(!sheet)return;privacy.current=installStayPrintPrivacy(window,document,'JinMemo - '+(english?'Stay confirmation':'Xac nhan dat phong')+' - '+sheet.code);return()=>{privacy.current?.dispose();privacy.current=null;};},[sheet?.code,english]);
 async function open(){if(running.current)return;running.current=true;setBusy(true);setError('');setNotice('');try{setSheet(await fetchSheet());setEnglish(en);}catch(e){setError((e as Error).message);}finally{running.current=false;setBusy(false);}}
 async function print(){if(!sheet||running.current)return;running.current=true;setBusy(true);setError('');setNotice('');try{const latest=await fetchSheet();if(latest.version!==sheet.version){setSheet(latest);setNotice(t('Đơn vừa được cập nhật. Kiểm tra phiếu mới rồi bấm In lần nữa.','This booking has changed. Review the updated document, then press Print again.'));return;}privacy.current?.print();}catch(e){setSheet(null);setError((e as Error).message);}finally{running.current=false;setBusy(false);}}
 return <><button type="button" className="stay-print-trigger" disabled={busy||!eligible} onClick={()=>void open()}>{busy&&!sheet?t('Đang tải phiếu…','Loading confirmation…'):t('Xem / in xác nhận phòng','View / print confirmation')}</button>{!eligible&&<small className="stay-print-hint">{t('Xác nhận phòng trước khi in phiếu.','A confirmed booking is required to print.')}</small>}{error&&!sheet&&<p className="stay-print-error" role="alert">{error}</p>}{sheet&&<dialog ref={dialog} className="stay-print-preview" aria-label={t('Xem trước xác nhận đặt phòng','Stay confirmation preview')} onCancel={e=>{if(busy)e.preventDefault();else setSheet(null);}}><header><label>{t('Ngôn ngữ phiếu','Document language')}<select value={english?'en':'vi'} disabled={busy} onChange={e=>setEnglish(e.target.value==='en')}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label><div><button className="stay-print-control primary" type="button" disabled={busy} onClick={()=>void print()}>{busy?t('Đang kiểm tra…','Checking…'):t('In / Lưu PDF','Print / Save PDF')}</button><button className="stay-print-control" type="button" disabled={busy} onClick={()=>setSheet(null)}>{t('Đóng','Close')}</button></div></header>{notice&&<p className="stay-print-notice" role="status">{notice}</p>}<StayConfirmationDocument sheet={sheet} en={english}/></dialog>}{sheet&&createPortal(<div className="stay-confirmation-print-root" aria-hidden="true"><StayConfirmationDocument sheet={sheet} en={english}/></div>,document.body)}</>;
}
