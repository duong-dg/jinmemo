'use client';
import {specialPriceConflicts} from '../../../lib/special-price-conflicts';
import type {PriceGroup,SpecialPriceSchedule} from '../../../lib/special-price-copy';
const labels:Record<PriceGroup,string>={ADULT:'Người lớn',CHILD:'Trẻ em',SENIOR:'Người cao tuổi',LOCAL_ADULT:'Người lớn địa phương',LOCAL_CHILD:'Trẻ em địa phương',LOCAL_SENIOR:'Người cao tuổi địa phương'};
const day=(value:string)=>value.split('-').reverse().join('/');
export function SpecialPriceWarnings({schedules,variants}:{schedules:SpecialPriceSchedule[];variants:{id:string;name:string}[]}){
 const {conflicts,truncated}=specialPriceConflicts(schedules);
 if(!conflicts.length)return null;
 function focus(index:number){const card=document.getElementById('special-price-'+schedules[index].id);card?.focus({preventScroll:true});card?.scrollIntoView({block:'start'});}
 return <aside className="special-price-warnings" aria-label="Lịch giá cần kiểm tra"><details open><summary>{conflicts.length}{truncated?'+':''} cặp lịch giá trùng phạm vi và độ ưu tiên</summary><p>Kiểm tra các lịch dưới đây trước khi lưu. Đổi ngày, thứ áp dụng hoặc độ ưu tiên; hệ thống không tự sửa giá hay xóa lịch.</p><ul>{conflicts.map(conflict=><li key={conflict.first+'-'+conflict.second}><strong>{variants.find(variant=>variant.id===conflict.variantId)?.name||'Gói không còn tồn tại'} · Lịch {conflict.first+1} và {conflict.second+1}</strong><span>{conflict.groups.map(group=>labels[group]).join(', ')} · Ưu tiên {conflict.priority}</span><small>Phạm vi chồng: {day(conflict.startDate)}–{day(conflict.endDate)} · {conflict.weekdays.map(day=>day===7?'CN':'T'+(day+1)).join(', ')}</small><div><button type="button" className="outline-button" onClick={()=>focus(conflict.first)}>Tới lịch {conflict.first+1}</button><button type="button" className="outline-button" onClick={()=>focus(conflict.second)}>Tới lịch {conflict.second+1}</button></div></li>)}</ul>{truncated&&<p>Chỉ hiện 20 cặp đầu tiên. Sửa các lịch đang hiện để rà tiếp những cặp còn lại.</p>}</details></aside>;
}
