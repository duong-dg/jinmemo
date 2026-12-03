'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {DraftQuoteActions} from './draft-quote-actions';
import {DatePicker} from '../../components/date-picker';
import {scheduleSlots,type ScheduledVariant} from '../../../lib/time-slots';
import {vietnamToday} from '../../../lib/sale-calendar';
import './draft-price-preview.css';

type Product={id:string;name:string;variants:(ScheduledVariant&{id:string;name:string;prices:Partial<Record<string,number>>})[]};
type Line={quantity?:number;listSubtotal?:number;onlineSubtotal?:number;customerType:string;listPrice:number;onlinePrice:number;discount:number;ruleId:string;rule?:{id:string;startDate:string;endDate:string;priority:number}};
type Result={timeSlot?:{start:string;end?:string};total?:number;onlineTotal?:number;discountTotal?:number;guestCount?:number;lines:Line[]};
const names:Record<string,string>={ADULT:'Người lớn',CHILD:'Trẻ em',SENIOR:'Người cao tuổi',LOCAL_ADULT:'Người lớn · Địa phương',LOCAL_CHILD:'Trẻ em · Địa phương',LOCAL_SENIOR:'Người cao tuổi · Địa phương'};
const money=(value:number)=>value.toLocaleString('vi-VN')+'đ';
const day=(value:string)=>value.split('-').reverse().join('/');

export function DraftPricePreview({product}:{product:Product}){
 const [date,setDate]=useState(vietnamToday),[selectedVariant,setSelectedVariant]=useState(product.variants[0]?.id||''),[selectedSlot,setSelectedSlot]=useState(''),[withGuests,setWithGuests]=useState(false),[guestQuantities,setGuestQuantities]=useState<Record<string,Record<string,number>>>({});
 const variant=product.variants.find(row=>row.id===selectedVariant)||product.variants[0],slots=scheduleSlots(variant||{},date),slotId=slots.find(slot=>slot.id===selectedSlot)?.id||slots[0]?.id;
 const groups=Object.keys(variant?.prices||{}),quantity=(group:string,index:number)=>guestQuantities[variant?.id||'']?.[group]??(index===0?1:0);
 const body=useMemo(()=>JSON.stringify({product,variantId:variant?.id||'',date,...(slotId?{slotId}:{}),...(withGuests?{quantities:Object.fromEntries(Object.keys(variant?.prices||{}).map((group,index)=>[group,guestQuantities[variant!.id]?.[group]??(index===0?1:0)]))}:{})}),[product,variant,date,slotId,withGuests,guestQuantities]),currentBody=useRef(body);currentBody.current=body;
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
 <label className="draft-preview-mode"><input type="checkbox" checked={withGuests} onChange={event=>setWithGuests(event.target.checked)}/>Thử báo giá theo số lượng khách</label>
 {withGuests&&<div className="draft-preview-guests">{groups.map((group,index)=><label key={group}>{names[group]||group}<input type="number" min={0} max={50} step={1} value={quantity(group,index)} onChange={event=>{const next=Number(event.target.value);setGuestQuantities(values=>({...values,[variant!.id]:{...Object.fromEntries(groups.map((key,i)=>[key,quantity(key,i)])),[group]:next}}));}}/></label>)}</div>}
 <button type="button" className="outline-button" disabled={busy||!variant||!date} onClick={()=>void check()}>{busy?'Đang kiểm tra…':'Kiểm tra giá đang sửa'}</button>
 {error?.body===body&&<p className="admin-error" role="alert">{error.message}</p>}
 {visible&&<div className="draft-price-result"><p role="status">{withGuests?'Báo giá thử theo số lượng':'Đơn giá của bản đang sửa'} · {variant?.name} · {day(date)}</p><div className="draft-price-table"><table><thead><tr><th>Nhóm khách</th>{withGuests&&<th>Số khách</th>}<th>Đơn giá niêm yết</th><th>Đơn giá online</th><th>Giá áp dụng</th></tr></thead><tbody>{visible.lines.map(line=><tr key={line.customerType}><td>{names[line.customerType]||line.customerType}</td>{withGuests&&<td>{line.quantity}</td>}<td>{money(line.listPrice)}</td><td><strong>{money(line.onlinePrice)}</strong>{line.discount>0&&<small>Giảm {money(line.discount)}</small>}</td><td>{line.rule?<><span>Lịch giá đặc biệt</span><small>{day(line.rule.startDate)}–{day(line.rule.endDate)} · Ưu tiên {line.rule.priority}</small></>:'Giá cơ bản'}</td></tr>)}</tbody></table></div>{withGuests&&visible.total!==undefined&&visible.onlineTotal!==undefined&&<dl className="draft-preview-totals"><div><dt>Số khách</dt><dd>{visible.guestCount}</dd></div><div><dt>Tổng niêm yết</dt><dd>{money(visible.total)}</dd></div><div><dt>Ưu đãi online</dt><dd>−{money(visible.discountTotal||0)}</dd></div><div><dt>Tổng online</dt><dd><strong>{money(visible.onlineTotal)}</strong></dd></div></dl>}{withGuests&&visible.total!==undefined&&visible.onlineTotal!==undefined&&<DraftQuoteActions quote={{...visible,productName:product.name,variantName:variant?.name||'',date}}/>}</div>}
 <p className="admin-hint draft-price-scope">{withGuests?'Báo giá thử có kiểm tra số khách của tour và người lớn đi cùng. Chưa kiểm tra tồn vé, voucher hoặc giá CTV; không tạo đơn hay giữ chỗ.':'Đây là đơn giá từng nhóm khách, chưa kiểm tra số khách tối thiểu/tối đa, tồn vé, voucher hoặc giá CTV.'} Bấm Lưu thay đổi khi đã kiểm tra xong.</p></section>;
}
