import {calculateStay,stayNight,stayNights,stayToday,type StayProperty,type StaySelection} from './stay-pricing';

export type StayAvailabilitySelection=Omit<StaySelection,'roomId'|'voucherCode'>;
export type StayReservation={hotel_id:string;room_id:string;check_in:string;check_out:string;rooms:number};
export type StayOffer={roomId:string;available:boolean;reason?:'PAST_DATE'|'MIN_NIGHTS'|'MAX_NIGHTS'|'NO_CHILDREN'|'CAPACITY'|'NO_RATE'|'CLOSED'|'SOLD_OUT'|'UNAVAILABLE';total?:number;originalTotal?:number;nights?:number;suggestion?:{rooms:number;total:number}};

// Public projection only. Never return room/rate objects, cost or supplier notes.
export function stayRoomOffers(property:StayProperty,input:StayAvailabilitySelection,reservations:StayReservation[]):StayOffer[]{
 const nights=stayNights(input.checkIn,input.checkOut);
 return property.rooms.filter(room=>room.active).map(room=>{
  const unavailable=(reason:StayOffer['reason']):StayOffer=>({roomId:room.id,available:false,reason});
  if(input.checkIn<stayToday())return unavailable('PAST_DATE');
  if(nights.length<property.minNights)return unavailable('MIN_NIGHTS');
  if(nights.length>property.maxNights)return unavailable('MAX_NIGHTS');
  if(input.children>0&&!room.maxChildren)return unavailable('NO_CHILDREN');
  if(input.adults+input.children>room.maxGuests*input.rooms||input.adults>room.maxAdults*input.rooms||input.children>room.maxChildren*input.rooms){
   const needed=Math.max(Math.ceil((input.adults+input.children)/room.maxGuests),Math.ceil(input.adults/room.maxAdults),input.children?Math.ceil(input.children/room.maxChildren):0);
   // Recheck this room type only, once at its minimum capacity. Never suggest unavailable stock.
   const candidate=needed>input.rooms&&needed<=20?stayRoomOffers({...property,rooms:[room]},{...input,rooms:needed},reservations)[0]:undefined;
   return {...unavailable('CAPACITY'),...(candidate?.available?{suggestion:{rooms:needed,total:candidate.total!}}:{})};
  }
  if(room.saleFrom&&input.checkIn<room.saleFrom||room.saleTo&&nights[nights.length-1]>room.saleTo)return unavailable('NO_RATE');
  const held=reservations.filter(r=>r.hotel_id===property.id&&r.room_id===room.id);
  const nightly=nights.map(date=>stayNight(room,date));
  if(nightly.some(night=>night.closed))return unavailable('CLOSED');
  if(nightly.some(night=>night.stock-held.filter(r=>r.check_in<=night.date&&r.check_out>night.date).reduce((sum,r)=>sum+r.rooms,0)<input.rooms))return unavailable('SOLD_OUT');
  try{
   const quote=calculateStay(property,{...input,roomId:room.id,voucherCode:''});
   return {roomId:room.id,available:true,total:quote.total,originalTotal:quote.originalTotal,nights:quote.nights.length};
  }catch{return unavailable('UNAVAILABLE');}
 });
}
