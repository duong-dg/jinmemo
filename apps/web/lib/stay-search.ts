import {stayCount,stayDateRange} from './stay-forms';
import {stayDay} from './stays';
export type StaySearch={checkIn:string;checkOut:string;rooms:number;adults:number;children:number;query:string};
export function readStaySearch(params:URLSearchParams,today=stayDay()):StaySearch|null{
 if(!['checkIn','checkOut','rooms','adults','children','query'].some(key=>params.has(key)))return null;
 const range=stayDateRange(params.get('checkIn')||undefined,params.get('checkOut')||undefined,{},today);
 return {...range,rooms:stayCount(params.get('rooms'),1,20),adults:stayCount(params.get('adults'),1,100,2),children:stayCount(params.get('children'),0,100),query:(params.get('query')||'').trim().slice(0,120)};
}
export function staySearchParams(value:StaySearch){
 const params=new URLSearchParams({checkIn:value.checkIn,checkOut:value.checkOut,rooms:String(value.rooms),adults:String(value.adults),children:String(value.children)});
 if(value.query.trim())params.set('query',value.query.trim().slice(0,120));
 return params;
}
