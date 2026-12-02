'use client';
import {useState} from 'react';
import {DatePicker} from '../../components/date-picker';
import {copySpecialPriceSchedule,nextPriceYearDate,specialPriceScheduleConflicts,type SpecialPriceSchedule,type SpecialPriceVariant,type PriceGroup} from '../../../lib/special-price-copy';

const labels:Record<PriceGroup,string>={ADULT:'Người lớn',CHILD:'Trẻ em',SENIOR:'Người cao tuổi',LOCAL_ADULT:'Người lớn · Địa phương',LOCAL_CHILD:'Trẻ em · Địa phương',LOCAL_SENIOR:'Người cao tuổi · Địa phương'};
export function SpecialPriceCopy({source,variants,schedules,productId,onCopy}:{source:SpecialPriceSchedule;variants:SpecialPriceVariant[];schedules:SpecialPriceSchedule[];productId:string;onCopy:(schedule:SpecialPriceSchedule)=>void}){
 const [targetId,setTargetId]=useState(source.variantId),[from,setFrom]=useState(()=>nextPriceYearDate(source.startDate)),[to,setTo]=useState(()=>nextPriceYearDate(source.endDate)),[priority,setPriority]=useState(String(source.priority)),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const target=variants.find(variant=>variant.id===targetId),entries=source.entries.filter(entry=>target?.prices[entry.customerType]!==undefined),skipped=source.entries.length-entries.length;
 return <div className="special-price-copy"><details><summary>Sao chép lịch giá</summary><p className="admin-hint">Giữ nguyên giá, thứ áp dụng và nhóm khách phù hợp. Ngày gợi ý là năm kế tiếp, có thể đổi trước khi sao chép. Kiểm tra lại ngày lễ; thao tác không mở thêm ngày bán.</p>
  <div className="field-grid"><label>Gói nhận bản sao<select value={targetId} onChange={event=>{setTargetId(event.target.value);setError('');setNotice('');}}>{variants.map(variant=><option key={variant.id} value={variant.id}>{variant.name}</option>)}</select></label>
   <label>Độ ưu tiên bản sao<input inputMode="numeric" maxLength={5} value={priority} onChange={event=>{setPriority(event.target.value);setError('');setNotice('');}}/></label>
   <DatePicker label="Bản sao · Từ ngày" value={from} onChange={value=>{setFrom(value);if(to<value)setTo(value);setError('');setNotice('');}}/>
   <DatePicker label="Bản sao · Đến ngày" value={to} min={from} onChange={value=>{setTo(value);setError('');setNotice('');}}/>
  </div>
  <div className="special-price-copy-preview"><strong>{entries.length} nhóm khách sẽ sao chép</strong>{entries.map(entry=><div key={entry.id}><span>{labels[entry.customerType]}</span><b>{entry.amount.toLocaleString('vi-VN')}đ</b></div>)}{skipped>0&&<small>Bỏ qua {skipped} nhóm khách không có giá cơ bản ở gói đích.</small>}</div>
  <button type="button" className="outline-button" disabled={!target||!entries.length} onClick={()=>{setError('');setNotice('');try{if(!target)return;const copied=copySpecialPriceSchedule(source,target,productId,from,to,priority.trim()?Number(priority):NaN);if(specialPriceScheduleConflicts(copied.schedule,schedules))throw new Error('Trùng ngày, nhóm khách và độ ưu tiên với lịch giá hiện có. Đổi khoảng ngày hoặc độ ưu tiên trước khi sao chép.');onCopy(copied.schedule);setNotice('Đã thêm bản sao cho '+target.name+'. Kiểm tra rồi bấm Lưu thay đổi để áp dụng.');}catch(cause){setError((cause as Error).message);}}}>Thêm bản sao vào lịch</button>
  {error&&<p className="admin-error" role="alert">{error}</p>}
 </details>{notice&&<p className="admin-success" role="status">{notice}</p>}</div>;
}
