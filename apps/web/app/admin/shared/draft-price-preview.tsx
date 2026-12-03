'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {DatePicker} from '../../components/date-picker';
import {scheduleSlots,type ScheduledVariant} from '../../../lib/time-slots';
import {vietnamToday} from '../../../lib/sale-calendar';
import './draft-price-preview.css';

type Product={id:string;variants:(ScheduledVariant&{id:string;name:string})[]};
type Line={customerType:string;listPrice:number;onlinePrice:number;discount:number;ruleId:string;rule?:{id:string;startDate:string;endDate:string;priority:number}};
type Result={lines:Line[]};
const names:Record<string,string>={ADULT:'Người lớn',CHILD:'Trẻ em',SENIOR:'Người cao tuổi',LOCAL_ADULT:'Người lớn · Địa phương',LOCAL_CHILD:'Trẻ em · Địa phương',LOCAL_SENIOR:'Người cao tuổi · Địa phương'};
const money=(value:number)=>value.toLocaleString('vi-VN')+'đ';
const day=(value:string)=>value.split('-').reverse().join('/');

export function DraftPricePreview({product}:{product:Product}){
 const [date,setDate]=useState(vietnamToday),[selectedVariant,setSelectedVariant]=useState(product.variants[0]?.id||''),[selectedSlot,setSelectedSlot]=useState('');
 const variant=product.variants.find(row=>row.id===selectedVariant)||product.variants[0],slots=scheduleSlots(variant||{},date),slotId=slots.find(slot=>slot.id===selectedSlot)?.id||slots[0]?.id;
 const body=useMemo(()=>JSON.stringify({product,variantId:variant?.id||'',date,...(slotId?{slotId}:{})}),[product,variant?.id,date,slotId]),currentBody=useRef(body);currentBody.current=body;
 const [result,setResult]=useState<{body:string;data:Result}|null>(null),[error,setError]=useState<{body:string;message:string}|null>(null),[pending,setPending]=useState(''),controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>{controller.current?.abort();},[body]);
 const busy=pending===body,visible=result?.body===body?result.data:null;
 async function check(){
  if(busy||!variant)return;controller.current?.abort();const request=new AbortController();controller.current=request;setPending(body);setError(null);setResult(null);
  try{const response=await fetch('/api/v1/admin/products/price-preview',{method:'POST',headers:{'Content-Type':'application/json','X-JinMemo-Admin':'1'},body,cache:'no-store',signal:request.signal}),data=await response.json().catch(()=>null);
   if(!response.ok||!data?.data)throw new Error(Array.isArray(data?.message)?data.message.join('\n'):data?.message||'Chưa kiểm tra được giá. Vui lòng thử lại.');
   if(!request.signal.aborted&&currentBody.current===body)setResult({body,data:data.data});
  }catch(cause){if(!request.signal.aborted&&currentBody.current===body)setError({body,message:cause instanceof TypeError?'Không kết nối được. Vui lòng thử lại.':(cause as Error).message});}
  finally{if(controller.current===request)setPending(value=>value===body?'':value);}
 }
 return <section className="draft-price-preview"><h3>Kiểm tra giá bản đang sửa</h3><p className="admin-hint">Kiểm tra trước khi lưu, kể cả gói hoặc lịch giá vừa thêm. Kết quả chỉ dùng dữ liệu đang sửa, không cập nhật website.</p>
 <div className="field-grid"><DatePicker label="Ngày kiểm tra giá" value={date} onChange={setDate}/><label>Gói kiểm tra<select value={variant?.id||''} onChange={event=>{setSelectedVariant(event.target.value);setSelectedSlot('');}}>{product.variants.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>{slots.length>1&&<label>Suất sử dụng<select value={slotId||''} onChange={event=>setSelectedSlot(event.target.value)}>{slots.map(slot=><option key={slot.id} value={slot.id}>{slot.start}{slot.end?' – '+slot.end:''}</option>)}</select></label>}</div>
 <button type="button" className="outline-button" disabled={busy||!variant||!date} onClick={()=>void check()}>{busy?'Đang kiểm tra…':'Kiểm tra giá đang sửa'}</button>
 {error?.body===body&&<p className="admin-error" role="alert">{error.message}</p>}
 {visible&&<div className="draft-price-result"><p role="status">Đơn giá của bản đang sửa · {variant?.name} · {day(date)}</p><div className="draft-price-table"><table><thead><tr><th>Nhóm khách</th><th>Niêm yết</th><th>Online</th><th>Giá áp dụng</th></tr></thead><tbody>{visible.lines.map(line=><tr key={line.customerType}><td>{names[line.customerType]||line.customerType}</td><td>{money(line.listPrice)}</td><td><strong>{money(line.onlinePrice)}</strong>{line.discount>0&&<small>Giảm {money(line.discount)}</small>}</td><td>{line.rule?<><span>Lịch giá đặc biệt</span><small>{day(line.rule.startDate)}–{day(line.rule.endDate)} · Ưu tiên {line.rule.priority}</small></>:'Giá cơ bản'}</td></tr>)}</tbody></table></div></div>}
 <p className="admin-hint draft-price-scope">Đây là đơn giá từng nhóm khách, chưa kiểm tra số khách tối thiểu/tối đa, tồn vé, voucher hoặc giá CTV. Bấm Lưu thay đổi khi đã kiểm tra xong.</p></section>;
}
