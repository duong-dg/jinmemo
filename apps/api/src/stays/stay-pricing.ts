import {z} from 'zod';
export const stayDate=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>{const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;},'Ngày không hợp lệ.');
const money=z.number().int().min(0).max(100000000);
export const stayDiscount=z.object({type:z.enum(['NONE','PERCENT','FIXED']),value:money}).strict().refine(d=>d.type!=='PERCENT'||d.value<=100,'Giảm phần trăm tối đa 100%.');
export const stayRate=z.object({id:z.uuid(),from:stayDate,to:stayDate,weekdays:z.array(z.number().int().min(0).max(6)).max(7).default([]),price:money.optional(),cost:money.nullable().optional(),stock:z.number().int().min(0).max(1000).optional(),closed:z.boolean().optional(),discount:stayDiscount.optional(),priority:z.number().int().min(0).max(1000).default(10),note:z.string().trim().max(300).default('')}).strict().refine(r=>r.from<=r.to,'Ngày kết thúc phải sau ngày bắt đầu.').refine(r=>new Set(r.weekdays).size===r.weekdays.length,'Thứ bị trùng.').refine(r=>r.price!==undefined||r.cost!==undefined||r.stock!==undefined||r.closed!==undefined||r.discount!==undefined,'Thêm giá bán, giá vốn, tồn, đóng ngày hoặc ưu đãi.');
export const stayRoom=z.object({id:z.uuid(),name:z.string().trim().min(1).max(150),nameEn:z.string().trim().max(150).default(''),description:z.string().trim().max(2000).default(''),descriptionEn:z.string().trim().max(2000).default(''),imageId:z.uuid().optional(),beds:z.string().trim().max(150).default(''),bedsEn:z.string().trim().max(150).default(''),maxGuests:z.number().int().min(1).max(30),maxAdults:z.number().int().min(1).max(30),maxChildren:z.number().int().min(0).max(20),price:money.refine(n=>n>0,'Giá cơ bản phải lớn hơn 0.'),cost:money.nullable().optional(),stock:z.number().int().min(0).max(1000),active:z.boolean(),saleFrom:stayDate.optional(),saleTo:stayDate.optional(),discount:stayDiscount.default({type:'NONE',value:0}),rates:z.array(stayRate).max(500).default([])}).strict().refine(r=>!r.saleFrom||!r.saleTo||r.saleFrom<=r.saleTo,'Khoảng mở bán không hợp lệ.').refine(r=>r.maxAdults<=r.maxGuests&&r.maxChildren<=r.maxGuests,'Sức chứa người lớn/trẻ em không vượt tổng khách.').refine(r=>new Set(r.rates.map(rule=>rule.id)).size===r.rates.length,'Lịch giá bị trùng mã.');
export const stayProperty=z.object({id:z.uuid(),version:z.number().int().nonnegative(),slug:z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(150).refine(s=>!['tra-cuu','booking'].includes(s),'Đường dẫn được dành cho tra cứu.'),slugEn:z.string().trim().regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/).max(150).default('').refine(s=>!['booking','tra-cuu'].includes(s),'Đường dẫn được dành cho tra cứu.'),name:z.string().trim().min(1).max(180),nameEn:z.string().trim().max(180).default(''),description:z.string().trim().max(15000).default(''),descriptionEn:z.string().trim().max(15000).default(''),destinationId:z.uuid().optional(),destination:z.string().trim().min(1).max(150),destinationEn:z.string().trim().max(150).default(''),address:z.string().trim().min(3).max(500),addressEn:z.string().trim().max(500).default(''),mapUrl:z.union([z.literal(''),z.url().refine(v=>v.startsWith('https://'))]).default(''),coverId:z.uuid().optional(),galleryIds:z.array(z.uuid()).max(20).default([]),amenities:z.string().trim().max(3000).default(''),amenitiesEn:z.string().trim().max(3000).default(''),policy:z.string().trim().max(8000).default(''),policyEn:z.string().trim().max(8000).default(''),checkInTime:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('14:00'),checkOutTime:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('12:00'),minNights:z.number().int().min(1).max(30).default(1),maxNights:z.number().int().min(1).max(30).default(30),status:z.enum(['DRAFT','PUBLISHED','ARCHIVED']),sortOrder:z.number().int().min(0).max(10000).default(100),rooms:z.array(stayRoom).max(30)}).strict().refine(p=>p.minNights<=p.maxNights,'Số đêm tối thiểu không vượt tối đa.').refine(p=>new Set(p.rooms.map(r=>r.id)).size===p.rooms.length,'Loại phòng bị trùng mã.');
export type StayProperty=z.infer<typeof stayProperty>;
export type StayRoom=z.infer<typeof stayRoom>;
export const staySelection=z.object({hotelId:z.uuid(),roomId:z.uuid(),checkIn:stayDate,checkOut:stayDate,rooms:z.number().int().min(1).max(20),adults:z.number().int().min(1).max(100),children:z.number().int().min(0).max(100),voucherCode:z.string().trim().toUpperCase().max(40).default(''),locale:z.enum(['vi','en']).default('vi')}).strict();
export type StaySelection=z.infer<typeof staySelection>;
export const stayToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function stayNights(checkIn:string,checkOut:string){
 if(!stayDate.safeParse(checkIn).success||!stayDate.safeParse(checkOut).success)throw new Error('Ngày lưu trú không hợp lệ.');
 const length=(Date.parse(checkOut+'T00:00:00Z')-Date.parse(checkIn+'T00:00:00Z'))/86400000;
 if(length<1||length>30)throw new Error('Mỗi lần đặt từ 1 đến 30 đêm. Ngày trả phòng phải sau ngày nhận.');
 return Array.from({length},(_,i)=>new Date(Date.parse(checkIn+'T00:00:00Z')+i*86400000).toISOString().slice(0,10));
}
export function stayRules(room:StayRoom,date:string){
 const weekday=new Date(date+'T00:00:00Z').getUTCDay();
 return room.rates.map((r,index)=>({...r,index})).filter(r=>r.from<=date&&r.to>=date&&(!r.weekdays.length||r.weekdays.includes(weekday))).sort((a,b)=>b.priority-a.priority||(Date.parse(a.to)-Date.parse(a.from))-(Date.parse(b.to)-Date.parse(b.from))||b.index-a.index);
}
export function stayNight(room:StayRoom,date:string){
 if(room.saleFrom&&date<room.saleFrom||room.saleTo&&date>room.saleTo)throw new Error('Loại phòng chưa có giá cho đêm '+date+'.');
 const rules=stayRules(room,date);
 const closed=rules.find(r=>r.closed!==undefined)?.closed??false,price=rules.find(r=>r.price!==undefined)?.price??room.price,stock=rules.find(r=>r.stock!==undefined)?.stock??room.stock,discount=rules.find(r=>r.discount!==undefined)?.discount??room.discount;
 const reduction=discount.type==='PERCENT'?Math.floor(price*discount.value/100):discount.type==='FIXED'?Math.min(price,discount.value):0;
 return {date,closed,price,stock,discount:reduction,unitPrice:price-reduction};
}
export function calculateStay(property:StayProperty,input:StaySelection){
 const room=property.rooms.find(r=>r.id===input.roomId&&r.active);if(!room)throw new Error('Loại phòng chưa mở bán.');
 if(input.checkIn<stayToday())throw new Error('Ngày nhận phòng đã qua.');
 const nights=stayNights(input.checkIn,input.checkOut);if(nights.length<property.minNights||nights.length>property.maxNights)throw new Error('Cơ sở nhận đặt từ '+property.minNights+' đến '+property.maxNights+' đêm.');
 if(input.adults+input.children>room.maxGuests*input.rooms||input.adults>room.maxAdults*input.rooms||input.children>room.maxChildren*input.rooms)throw new Error('Số khách vượt sức chứa của loại phòng. Hãy tăng số phòng hoặc đổi loại.');
 const lines=nights.map(date=>{const night=stayNight(room,date);if(night.closed||night.stock<input.rooms)throw new Error('Đêm '+date+' đã khóa bán hoặc không đủ phòng.');return {...night,quantity:input.rooms,total:night.unitPrice*input.rooms};});
 const subtotal=lines.reduce((sum,l)=>sum+l.total,0);if(subtotal<0||subtotal>15000000000)throw new Error('Tổng tiền lưu trú không hợp lệ.');
 return {room,nights:lines,subtotal,originalTotal:lines.reduce((sum,l)=>sum+l.price*input.rooms,0),total:subtotal};
}
