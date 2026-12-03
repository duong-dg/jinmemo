import type {PriceGroup,SpecialPriceSchedule} from './special-price-copy';
const days=[1,2,3,4,5,6,7];
export type SpecialPriceConflict={first:number;second:number;variantId:string;groups:PriceGroup[];priority:number;startDate:string;endDate:string;weekdays:number[]};
/** Mirrors the product save validator: intersect date ranges and configured weekdays. */
export function specialPriceConflicts(schedules:SpecialPriceSchedule[],limit=20){
 const conflicts:SpecialPriceConflict[]=[];
 for(let first=0;first<schedules.length;first++)for(let second=first+1;second<schedules.length;second++){
  const a=schedules[first],b=schedules[second];
  if(a.variantId!==b.variantId||a.priority!==b.priority||!a.startDate||!a.endDate||!b.startDate||!b.endDate||a.startDate>b.endDate||b.startDate>a.endDate)continue;
  const weekdays=(a.weekdays||days).filter(day=>(b.weekdays||days).includes(day)),groups=[...new Set(a.entries.filter(entry=>b.entries.some(other=>other.customerType===entry.customerType)).map(entry=>entry.customerType))];
  if(!weekdays.length||!groups.length)continue;
  if(conflicts.length>=limit)return{conflicts,truncated:true};
  conflicts.push({first,second,variantId:a.variantId,groups,priority:a.priority,startDate:a.startDate>b.startDate?a.startDate:b.startDate,endDate:a.endDate<b.endDate?a.endDate:b.endDate,weekdays:[...new Set(weekdays)].sort((x,y)=>x-y)});
 }
 return{conflicts,truncated:false};
}
