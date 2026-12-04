import {vietnamToday} from './sale-calendar';
export type WindowVariant={id:string;name:string;saleWindow?:{startDate?:string;endDate?:string}};
export function saleWindowAlerts(variants:WindowVariant[],today=vietnamToday()){
 const current=Date.parse(today+'T00:00:00Z');
 const rows=variants.flatMap(variant=>{
  const date=variant.saleWindow?.endDate;if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return[];
  const end=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(end)||new Date(end).toISOString().slice(0,10)!==date)return[];
  const daysLeft=Math.round((end-current)/86400000);if(!Number.isFinite(daysLeft)||daysLeft>30)return[];
  return[{id:variant.id,name:variant.name,endDate:date,daysLeft,expired:daysLeft<0}];
 }).sort((a,b)=>a.endDate.localeCompare(b.endDate));
 return{rows,ending:rows.filter(row=>!row.expired),expired:rows.filter(row=>row.expired)};
}
