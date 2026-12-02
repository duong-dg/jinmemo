export type PriceGroup='ADULT'|'CHILD'|'SENIOR'|'LOCAL_ADULT'|'LOCAL_CHILD'|'LOCAL_SENIOR';
export interface SpecialPriceRule{id:string;productId:string;variantId:string;customerType:PriceGroup;startDate:string;endDate:string;priority:number;amount:number;weekdays?:number[]}
export interface SpecialPriceVariant{id:string;name:string;prices:Partial<Record<PriceGroup,number>>}
export interface SpecialPriceSchedule{id:string;variantId:string;startDate:string;endDate:string;priority:number;weekdays?:number[];entries:SpecialPriceRule[]}

function validDate(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
export function nextPriceYearDate(value:string){
 if(!validDate(value))return value;
 const year=Number(value.slice(0,4))+1,month=Number(value.slice(5,7)),day=Number(value.slice(8));
 if(year>9999)return value;
 return new Date(Date.UTC(year,month-1,Math.min(day,new Date(Date.UTC(year,month,0)).getUTCDate()))).toISOString().slice(0,10);
}

export function copySpecialPriceSchedule(source:SpecialPriceSchedule,target:SpecialPriceVariant,productId:string,startDate:string,endDate:string,priority:number,newId:()=>string=()=>crypto.randomUUID()){
 if(!validDate(startDate)||!validDate(endDate)||startDate>endDate)throw new Error('Chọn khoảng ngày sao chép hợp lệ.');
 if(!Number.isInteger(priority)||priority<0||priority>10000)throw new Error('Độ ưu tiên phải là số nguyên từ 0 đến 10000.');
 const entries=source.entries.filter(entry=>target.prices[entry.customerType]!==undefined),skipped=source.entries.filter(entry=>target.prices[entry.customerType]===undefined);
 if(!entries.length)throw new Error('Gói đích không có nhóm khách phù hợp để sao chép.');
 const schedule:SpecialPriceSchedule={id:newId(),variantId:target.id,startDate,endDate,priority,weekdays:source.weekdays?[...source.weekdays]:undefined,entries:entries.map(entry=>({...entry,id:newId(),productId,variantId:target.id,startDate,endDate,priority,weekdays:source.weekdays?[...source.weekdays]:undefined}))};
 return {schedule,skipped};
}

export function specialPriceScheduleConflicts(candidate:SpecialPriceSchedule,schedules:SpecialPriceSchedule[]){
 return schedules.some(existing=>{
  if(existing.variantId!==candidate.variantId||existing.priority!==candidate.priority||!existing.entries.some(entry=>candidate.entries.some(other=>other.customerType===entry.customerType)))return false;
  const from=existing.startDate>candidate.startDate?existing.startDate:candidate.startDate,to=existing.endDate<candidate.endDate?existing.endDate:candidate.endDate;
  if(from>to||!validDate(from)||!validDate(to))return false;
  const first=Date.parse(from+'T00:00:00Z'),last=Date.parse(to+'T00:00:00Z');
  for(let offset=0;offset<7&&first+offset*86400000<=last;offset++){
   const weekday=new Date(first+offset*86400000).getUTCDay()||7;
   if((existing.weekdays||[1,2,3,4,5,6,7]).includes(weekday)&&(candidate.weekdays||[1,2,3,4,5,6,7]).includes(weekday))return true;
  }
  return false;
 });
}
