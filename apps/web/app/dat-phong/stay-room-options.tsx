'use client';
import {useEffect,useState} from 'react';
import {stayMoney,type PublicStay,type StayChoice} from '../../lib/stays';

type Offer={roomId:string;available:boolean;reason?:string;total?:number;originalTotal?:number;nights?:number};
const reasons:Record<string,[string,string]>={
 PAST_DATE:['Ngày nhận phòng đã qua.','The check-in date has passed.'],
 MIN_NIGHTS:['Chưa đủ số đêm tối thiểu của cơ sở.','The minimum stay has not been met.'],
 MAX_NIGHTS:['Vượt số đêm tối đa của cơ sở.','The maximum stay has been exceeded.'],
 NO_CHILDREN:['Loại phòng này không nhận trẻ em.','This room does not accommodate children.'],
 CAPACITY:['Không đủ sức chứa; tăng số phòng hoặc đổi loại.','Not enough capacity; add rooms or choose another type.'],
 NO_RATE:['Chưa có giá cho toàn bộ kỳ nghỉ.','Rates are not available for the entire stay.'],
 CLOSED:['Có đêm đang khóa bán; thử ngày khác.','One or more nights are closed; try other dates.'],
 SOLD_OUT:['Không đủ phòng cho toàn bộ kỳ nghỉ.','Not enough rooms for the entire stay.'],
 UNAVAILABLE:['Chưa đặt được với lựa chọn này.','Unavailable for this selection.']
};
export function StayRoomOptions({property:p,choice,selectedId,onSelect,onChecked,disabled,en,voucherApplied}:{property:PublicStay;choice:Omit<StayChoice,'roomId'|'voucherCode'>;selectedId:string;onSelect:(id:string)=>void;onChecked:()=>void;disabled:boolean;en:boolean;voucherApplied:boolean}){
 const t=(vi:string,english:string)=>en?english:vi,identity=JSON.stringify(choice),count=(n:number,vi:string,singular:string,plural=singular+'s')=>n+' '+(en?(n===1?singular:plural):vi);
 const [loaded,setLoaded]=useState<{identity:string;offers:Offer[]}>(),[loading,setLoading]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 const offers=loaded?.identity===identity?loaded.offers:undefined;
 useEffect(()=>{
  if(disabled)return;const controller=new AbortController();setLoading(true);setError('');
  const timer=setTimeout(()=>{fetch('/api/v1/stays/availability',{method:'POST',headers:{'Content-Type':'application/json'},body:identity,cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])}).then(async response=>{if(!response.ok)throw new Error();return response.json();}).then(data=>{if(!controller.signal.aborted){setLoaded({identity,offers:data.offers});onChecked();}}).catch(()=>{if(!controller.signal.aborted){setLoaded(undefined);setError(t('Chưa kiểm tra được các loại phòng. Bấm cập nhật để thử lại.','Could not check room types. Refresh to try again.'));}}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});},250);
  const poll=setInterval(()=>{if(!document.hidden)setRefresh(value=>value+1);},60000);
  return()=>{clearTimeout(timer);clearInterval(poll);controller.abort();};
 },[identity,refresh,disabled,onChecked]);
 return <section className="stay-content-card stay-room-options" aria-labelledby="stay-rooms-title"><div className="stay-room-options-heading"><h2 id="stay-rooms-title">{t('Chọn loại phòng','Choose your room')}</h2><button type="button" className="stay-room-refresh" disabled={disabled||loading} onClick={()=>setRefresh(value=>value+1)}>{loading?t('Đang kiểm tra…','Checking…'):t('Cập nhật giá & phòng','Refresh rates & rooms')}</button></div><p className="stay-room-period">{choice.checkIn} → {choice.checkOut} · {count(choice.rooms,'phòng','room')} · {count(choice.adults,'người lớn','adult')}{choice.children>0?' · '+count(choice.children,'trẻ em','child','children'):''}</p>{error&&<p className="stay-error" role="alert">{error}</p>}<div className="stay-rooms" aria-busy={loading}>{p.rooms.map(r=>{const offer=offers?.find(o=>o.roomId===r.id),selected=r.id===selectedId,unavailable=offer&&!offer.available;return <article key={r.id} className={'stay-room-card'+(selected?' is-selected':'')+(unavailable?' is-unavailable':'')}>{r.imageId&&<img src={'/api/v1/media/'+r.imageId} alt={r.name} loading="lazy" width={320} height={220}/>}<div><h3>{r.name}</h3><p>♙ {t('Tối đa','Up to')} {count(r.maxGuests,'khách','guest')} / {t('phòng','room')} · {count(r.maxAdults,'người lớn','adult')}{r.maxChildren>0?' · '+count(r.maxChildren,'trẻ em','child','children'):''}</p>{r.beds&&<p>▤ {r.beds}</p>}{r.description&&<p className="stay-preline">{r.description}</p>}{unavailable&&<p className="stay-room-unavailable">{(reasons[offer.reason||'UNAVAILABLE']||reasons.UNAVAILABLE)[en?1:0]}</p>}<footer><div>{offer?.available?<>{offer.originalTotal!>offer.total!&&<del>{stayMoney(offer.originalTotal!)}</del>}<strong>{stayMoney(offer.total!)}</strong><small>{count(choice.rooms,'phòng','room')} · {count(offer.nights!,'đêm','night')}{voucherApplied?' · '+t('chưa áp voucher','before voucher'):''}</small></>:unavailable?<span className="stay-room-unavailable-label">{t('Chưa khả dụng','Unavailable')}</span>:<span className="stay-room-rate-pending">{loading?t('Đang kiểm tra kỳ nghỉ…','Checking your stay…'):t('Chưa kiểm tra giá kỳ nghỉ','Stay rates not checked')}</span>}</div><button type="button" className={selected?'button':'outline-button'} disabled={disabled||!offer?.available} aria-pressed={selected} onClick={()=>onSelect(r.id)}>{selected?t('Đang chọn','Selected'):t('Chọn phòng','Select room')}</button></footer></div></article>;})}</div><p className="stay-room-availability-note">{t('Giá theo toàn bộ kỳ nghỉ, đã tính ưu đãi phòng. Phòng được giữ sau khi tạo đơn thành công.','Rates cover the entire stay and include room offers. Rooms are held after the booking is created successfully.')}</p></section>;
}
