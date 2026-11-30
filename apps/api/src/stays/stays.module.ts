import {BadRequestException,Body,ConflictException,Controller,ForbiddenException,Get,Injectable,Module,NotFoundException,Param,Post,Query,Req,Res,UseGuards} from '@nestjs/common';
import type {Request,Response} from 'express';
import type {PoolClient} from 'pg';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {z} from 'zod';
import {DatabaseService} from '../database/database.module';
import {AdminGuard,AuthModule} from '../admin/auth.module';
import {FeaturesService} from '../content/features.module';
import {MediaModule,MediaService} from '../content/media.module';
import {MailModule,MailService} from '../mail/mail.module';
import {PaymentsModule} from '../payments/payments.module';
import {HotelPayments,enqueueStayMail} from '../payments/hotel-payments';
import {ManualMethods} from '../payments/manual-methods';
import {RequestLimit} from '../http/request-limit';
import {stayProperty,staySelection,stayDate,stayToday,stayNights,stayNight,calculateStay,type StayProperty,type StaySelection} from './stay-pricing';

import {sharedStayDestination} from './stay-destination';
import {stayRoomOffers} from './stay-availability';
import {stayActivityLabels,stayActivityRow,stayBookingActions} from './stay-activity';
import {stayConfirmationSheet} from './stay-confirmation-sheet';
import {stayConfirmationFields,visibleStayConfirmation} from './stay-confirmation';
import {staysCsv} from './stays-csv';
import {stayBookingFilters,stayBookingWhere,stayBookingOrder,stayWorkModes,stayWorkCondition,stayBookingStates} from './stay-worklist';
import {readStayReminders,stayReminderInput} from './stay-reminders';
import {snapshotStayCost,summarizeStayFinance} from './stay-cost';

const key=z.string().regex(/^[a-f0-9]{64}$/);
const booking=staySelection.extend({requestId:z.uuid(),accessKey:key,expectedTotal:z.number().int().min(0).max(15000000000),paymentMethod:z.string().min(1).max(80),accepted:z.literal(true),contact:z.object({name:z.string().trim().min(2).max(120),phone:z.string().trim().regex(/^\+?[0-9 ()-]{8,25}$/).refine(value=>{const length=value.replace(/\D/g,'').length;return length>=8&&length<=15;},'Số điện thoại cần 8–15 chữ số'),email:z.email().max(200),note:z.string().trim().max(2000).default('')}).strict()}).strict();
const lookup=z.object({code:z.string().regex(/^JH[A-F0-9]{10}$/),accessKey:key.optional(),email:z.email().max(200).optional()}).strict().refine(v=>v.accessKey||v.email);
const voucher=z.object({id:z.uuid(),version:z.number().int().nonnegative(),code:z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{2,39}$/),name:z.string().trim().min(1).max(150),type:z.enum(['PERCENT','FIXED']),value:z.number().int().positive().max(100000000),maxDiscount:z.number().int().positive().max(15000000000).nullable().default(null),minSubtotal:z.number().int().nonnegative().max(15000000000).default(0),minNights:z.number().int().min(1).max(30).default(1),validFrom:stayDate,validTo:stayDate,checkInFrom:stayDate.optional(),checkInTo:stayDate.optional(),hotelIds:z.array(z.uuid()).max(200).default([]),maxUses:z.number().int().positive().max(1000000).nullable().default(null),stackWithOffers:z.boolean().default(false),enabled:z.boolean()}).strict().refine(v=>v.validFrom<=v.validTo&&(!v.checkInFrom||!v.checkInTo||v.checkInFrom<=v.checkInTo),'Khoảng ngày không hợp lệ.').refine(v=>v.type!=='PERCENT'||v.value<=100,'Giảm tối đa 100%.');
const states=stayBookingStates;
const transitions:Record<string,string[]>={PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['CHECKED_IN','CANCELLED'],CHECKED_IN:['COMPLETED'],COMPLETED:[],CANCELLED:[],EXPIRED:[]};
function parse<T>(schema:z.ZodType<T>,body:unknown):T{const p=schema.safeParse(body);if(!p.success)throw new BadRequestException(p.error.issues.map(i=>i.path.join('.')+': '+i.message).join('\n'));return p.data;}
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const online=(method:string)=>['VNPAY','VNPAY_QR','SEPAY','VNPAY_CARD','SEPAY_CARD','PAYPAL'].includes(method);

@Injectable()
export class StaysService{
 constructor(private readonly db:DatabaseService,private readonly features:FeaturesService,private readonly media:MediaService,private readonly mail:MailService,private readonly payments:HotelPayments,private readonly manual:ManualMethods){}
 private async expire(client:Pick<PoolClient,'query'>=this.db.pool){await client.query("UPDATE jinmemo_stay_bookings SET status='EXPIRED',version=version+1 WHERE status='PENDING' AND expires_at<=$1 AND data->>'paymentStatus'='UNPAID'",[new Date()]);}
 async properties(){const items=(await this.db.pool.query('SELECT * FROM jinmemo_stays ORDER BY updated_at DESC,id')).rows.map(row=>({...row.data,id:row.id,slug:row.slug,version:row.version,updatedAt:row.updated_at})) as (StayProperty&{updatedAt:string})[];if(!items.some(p=>p.destinationId))return items;const nodes=(await this.db.pool.query('SELECT data FROM jinmemo_destinations')).rows.map(r=>r.data);return items.map(p=>sharedStayDestination(p,nodes));}
 private publicProperty(p:StayProperty,lang='vi'){
  const en=lang==='en',name=(vi:string,english?:string)=>en&&english?english:vi;
  return {id:p.id,slug:en?(p.slugEn||p.slug):p.slug,name:name(p.name,p.nameEn),description:name(p.description,p.descriptionEn),destination:name(p.destination,p.destinationEn),address:name(p.address,p.addressEn),mapUrl:p.mapUrl,coverId:p.coverId,galleryIds:p.galleryIds,amenities:name(p.amenities,p.amenitiesEn),policy:name(p.policy,p.policyEn),checkInTime:p.checkInTime,checkOutTime:p.checkOutTime,minNights:p.minNights,maxNights:p.maxNights,languages:['vi','en'],localePaths:{vi:'/dat-phong/'+p.slug,en:'/en/stays/'+(p.slugEn||p.slug)},rooms:p.rooms.filter(r=>r.active).map(r=>({id:r.id,name:name(r.name,r.nameEn),description:name(r.description,r.descriptionEn),beds:name(r.beds,r.bedsEn),imageId:r.imageId,maxGuests:r.maxGuests,maxAdults:r.maxAdults,maxChildren:r.maxChildren,price:r.price,saleFrom:r.saleFrom,saleTo:r.saleTo,discount:r.discount})),fromPrice:p.rooms.filter(r=>r.active).reduce((min,r)=>Math.min(min,r.price),Infinity)};
 }
 async catalog(lang='vi'){const enabled=(await this.features.read()).staysEnabled;return {enabled,items:enabled?(await this.properties()).filter(p=>p.status==='PUBLISHED'&&p.rooms.some(r=>r.active)).sort((a,b)=>a.sortOrder-b.sortOrder).map(p=>this.publicProperty(p,lang)):[]};}
 async search(body:unknown){
  const input=parse(staySelection.omit({hotelId:true,roomId:true,voucherCode:true}).extend({query:z.string().trim().max(120).default('')}).strict(),body);await this.expire();if(!(await this.features.read()).staysEnabled)throw new ConflictException('Đặt phòng đang tắt.');
  try{stayNights(input.checkIn,input.checkOut);}catch(e){throw new BadRequestException((e as Error).message);}
  const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase(),needle=fold(input.query);
  const properties=(await this.properties()).filter(p=>p.status==='PUBLISHED'&&fold([p.name,p.nameEn,p.destination,p.destinationEn,p.address,p.addressEn].join(' ')).includes(needle)).sort((a,b)=>a.sortOrder-b.sortOrder);
  const reserved=(await this.db.pool.query("SELECT hotel_id,room_id,check_in,check_out,rooms FROM jinmemo_stay_bookings WHERE check_in<$1 AND check_out>$2 AND status NOT IN ('CANCELLED','EXPIRED')",[input.checkOut,input.checkIn])).rows;
  const items=properties.flatMap(p=>{const offers=stayRoomOffers(p,{...input,hotelId:p.id},reserved).filter(offer=>offer.available).sort((a,b)=>a.total!-b.total!);return offers.length?[{...this.publicProperty(p,input.locale),searchTotal:offers[0].total,searchRoomId:offers[0].roomId}]:[];});return {items};
 }
 async availability(body:unknown){
  const input=parse(staySelection.omit({roomId:true,voucherCode:true}).strict(),body);
  try{stayNights(input.checkIn,input.checkOut);}catch(e){throw new BadRequestException((e as Error).message);}
  await this.expire();const client=await this.db.pool.connect();
  try{await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
   if(!(await this.features.read(client)).staysEnabled)throw new NotFoundException('Đặt phòng đang tắt.');
   const row=(await client.query('SELECT id,data FROM jinmemo_stays WHERE id=$1',[input.hotelId])).rows[0];if(!row||row.data.status!=='PUBLISHED')throw new NotFoundException('Cơ sở chưa mở đặt phòng.');
   const reservations=(await client.query("SELECT hotel_id,room_id,check_in,check_out,rooms FROM jinmemo_stay_bookings WHERE hotel_id=$1 AND check_in<$2 AND check_out>$3 AND status NOT IN ('CANCELLED','EXPIRED')",[input.hotelId,input.checkOut,input.checkIn])).rows;
   const offers=stayRoomOffers({...row.data,id:row.id} as StayProperty,input,reservations);
   await client.query('COMMIT');return {hotelId:input.hotelId,offers};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 async detail(slug:string,lang='vi'){
  if(!(await this.features.read()).staysEnabled)throw new NotFoundException('Đặt phòng đang tắt.');const all=await this.properties();let p=all.find(p=>(lang==='en'?(p.slugEn||p.slug):p.slug)===slug);
  if(!p){const alias=(await this.db.pool.query('SELECT hotel_id FROM jinmemo_stay_aliases WHERE lang=$1 AND slug=$2',[lang==='en'?'en':'vi',slug])).rows[0];p=alias?all.find(p=>p.id===alias.hotel_id):undefined;}
  if(!p||p.status!=='PUBLISHED'||!p.rooms.some(r=>r.active))throw new NotFoundException('Không tìm thấy cơ sở lưu trú.');return this.publicProperty(p,lang);
 }
 async save(body:unknown,actor:string){
  let p=parse(stayProperty,body);if(p.status==='PUBLISHED'&&!p.rooms.some(r=>r.active))throw new BadRequestException('Thêm ít nhất một loại phòng đang mở trước khi xuất bản.');
  await this.media.validateIds([...(p.coverId?[p.coverId]:[]),...p.galleryIds,...p.rooms.flatMap(r=>r.imageId?[r.imageId]:[])]);
  const client=await this.db.pool.connect();try{await client.query('BEGIN');await client.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");await this.expire(client);
   if(p.destinationId){await client.query("SELECT id FROM jinmemo_migrations WHERE id='009_destination_lock' FOR UPDATE");p=sharedStayDestination(p,(await client.query('SELECT data FROM jinmemo_destinations')).rows.map(r=>r.data),true);}
   const old=(await client.query('SELECT * FROM jinmemo_stays WHERE id=$1 FOR UPDATE',[p.id])).rows[0];if(old?old.version!==p.version:p.version!==0)throw new ConflictException('Cơ sở vừa thay đổi. Tải lại trước khi lưu.');
   const all=(await client.query('SELECT id,slug,data FROM jinmemo_stays')).rows;
   if(all.some(row=>row.id!==p.id&&(row.slug===p.slug||(row.data.slugEn||row.slug)===(p.slugEn||p.slug))))throw new ConflictException('Đường dẫn lưu trú đã được sử dụng.');
   for(const [lang,slug] of [['vi',p.slug],['en',p.slugEn||p.slug]]){const alias=(await client.query('SELECT hotel_id FROM jinmemo_stay_aliases WHERE lang=$1 AND slug=$2',[lang,slug])).rows[0];if(alias&&alias.hotel_id!==p.id)throw new ConflictException('Đường dẫn cũ thuộc cơ sở khác.');}
   const reservations=(await client.query("SELECT * FROM jinmemo_stay_bookings WHERE hotel_id=$1 AND status NOT IN ('CANCELLED','EXPIRED','COMPLETED')",[p.id])).rows;
   const usage=new Map<string,number>();for(const b of reservations){if(!p.rooms.some(r=>r.id===b.room_id))throw new ConflictException('Loại phòng còn đơn đang xử lý, không thể xóa. Hãy tắt mở bán.');for(const date of stayNights(b.check_in,b.check_out)){const key=b.room_id+':'+date;usage.set(key,(usage.get(key)||0)+b.rooms);}}
   for(const [key,count] of usage){const [roomId,date]=key.split(':'),room=p.rooms.find(r=>r.id===roomId)!;if(room.saleFrom&&date<room.saleFrom||room.saleTo&&date>room.saleTo)continue;if(stayNight(room,date).stock<count)throw new ConflictException('Tồn đêm '+date+' thấp hơn '+count+' phòng đã giữ.');}
   const {version,...data}=p;if(old)await client.query('UPDATE jinmemo_stays SET slug=$1,data=$2,version=version+1,updated_at=now() WHERE id=$3',[p.slug,JSON.stringify(data),p.id]);else await client.query('INSERT INTO jinmemo_stays(id,slug,data)VALUES($1,$2,$3)',[p.id,p.slug,JSON.stringify(data)]);
   if(old){for(const [lang,previous,current] of [['vi',old.slug,p.slug],['en',old.data.slugEn||old.slug,p.slugEn||p.slug]])if(previous!==current)await client.query('INSERT INTO jinmemo_stay_aliases(lang,slug,hotel_id)VALUES($1,$2,$3) ON CONFLICT(lang,slug) DO NOTHING',[lang,previous,p.id]);}
   await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.property.save',p.id]);await client.query('COMMIT');return (await this.properties()).find(v=>v.id===p.id);
  }catch(error){await client.query('ROLLBACK');if((error as {code?:string}).code==='23505')throw new ConflictException('Đường dẫn cơ sở bị trùng.');throw error;}finally{client.release();}
 }
 async remove(id:string,body:unknown,actor:string){parse(z.uuid(),id);const {version}=parse(z.object({version:z.number().int().positive()}).strict(),body),client=await this.db.pool.connect();try{await client.query('BEGIN');await client.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");const p=(await client.query('SELECT version FROM jinmemo_stays WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!p||p.version!==version)throw new ConflictException('Cơ sở đã thay đổi.');if((await client.query('SELECT id FROM jinmemo_stay_bookings WHERE hotel_id=$1 LIMIT 1',[id])).rowCount)throw new ConflictException('Cơ sở đã có lịch sử đơn. Chuyển sang lưu trữ để giữ hồ sơ.');await client.query('DELETE FROM jinmemo_stay_aliases WHERE hotel_id=$1',[id]);await client.query('DELETE FROM jinmemo_stays WHERE id=$1',[id]);await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.property.delete',id]);await client.query('COMMIT');return {ok:true};}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}
 private async price(input:StaySelection,client:Pick<PoolClient,'query'>=this.db.pool,lock=false){
  if(!(await this.features.read(client)).staysEnabled)throw new ConflictException('Đặt phòng đang tắt.');
  const row=(await client.query('SELECT * FROM jinmemo_stays WHERE id=$1'+(lock?' FOR UPDATE':''),[input.hotelId])).rows[0];if(!row||row.data.status!=='PUBLISHED')throw new NotFoundException('Cơ sở chưa mở đặt phòng.');let property={...row.data,id:row.id,version:row.version} as StayProperty;if(property.destinationId)property=sharedStayDestination(property,(await client.query('SELECT data FROM jinmemo_destinations')).rows.map(r=>r.data));
  let base:ReturnType<typeof calculateStay>;try{base=calculateStay(property,input);}catch(e){throw new BadRequestException((e as Error).message);}
  const reservations=(await client.query("SELECT check_in,check_out,rooms FROM jinmemo_stay_bookings WHERE hotel_id=$1 AND room_id=$2 AND check_in<$3 AND check_out>$4 AND status NOT IN ('CANCELLED','EXPIRED')",[input.hotelId,input.roomId,input.checkOut,input.checkIn])).rows;
  const nights=base.nights.map(n=>{const used=reservations.filter(r=>r.check_in<=n.date&&r.check_out>n.date).reduce((sum,r)=>sum+r.rooms,0),remaining=Math.max(0,n.stock-used);if(remaining<input.rooms)throw new ConflictException('Đêm '+n.date+' chỉ còn '+remaining+' phòng.');return {...n,remaining};});
  let discount=0,voucherId:string|undefined;
  if(input.voucherCode){const v=(await client.query('SELECT * FROM jinmemo_stay_vouchers WHERE code=$1'+(lock?' FOR UPDATE':''),[input.voucherCode])).rows[0],c=v?.data,today=stayToday();if(!c||!c.enabled||today<c.validFrom||today>c.validTo||c.hotelIds?.length&&!c.hotelIds.includes(input.hotelId)||c.checkInFrom&&input.checkIn<c.checkInFrom||c.checkInTo&&input.checkIn>c.checkInTo||nights.length<c.minNights||base.subtotal<c.minSubtotal)throw new BadRequestException('Voucher phòng không hợp lệ hoặc chưa đủ điều kiện.');if(!c.stackWithOffers&&nights.some(n=>n.discount>0))throw new BadRequestException('Voucher này không cộng dồn ưu đãi phòng.');const count=Number((await client.query("SELECT COUNT(*) AS total FROM jinmemo_stay_bookings WHERE data->>'voucherId'=$1 AND status NOT IN ('CANCELLED','EXPIRED')",[v.id])).rows[0].total);if(c.maxUses!==null&&count>=c.maxUses)throw new ConflictException('Voucher phòng đã hết lượt.');discount=Math.min(base.subtotal,c.type==='FIXED'?c.value:Math.min(Math.floor(base.subtotal*c.value/100),c.maxDiscount??base.subtotal));voucherId=v.id;}
  return {property,room:base.room,nights,subtotal:base.subtotal,originalTotal:base.originalTotal,discount,voucherId,total:base.subtotal-discount};
 }
 async calendar(id:string,raw:unknown){
  parse(z.uuid(),id);const input=parse(z.object({roomId:z.uuid(),from:stayDate,to:stayDate}).strict(),raw),length=(Date.parse(input.to+'T00:00:00Z')-Date.parse(input.from+'T00:00:00Z'))/86400000+1;if(length<1||length>62)throw new BadRequestException('Xem tối đa 62 đêm trong một lần.');await this.expire();const row=(await this.db.pool.query('SELECT data FROM jinmemo_stays WHERE id=$1',[id])).rows[0],room=row?.data.rooms.find((r:any)=>r.id===input.roomId);if(!room)throw new NotFoundException('Loại phòng chưa được lưu. Lưu cơ sở trước khi xem lịch tồn.');
  const held=(await this.db.pool.query("SELECT check_in,check_out,rooms FROM jinmemo_stay_bookings WHERE hotel_id=$1 AND room_id=$2 AND check_in<=$3 AND check_out>$4 AND status NOT IN ('CANCELLED','EXPIRED')",[id,input.roomId,input.to,input.from])).rows;
  return {data:Array.from({length},(_,i)=>{const date=new Date(Date.parse(input.from+'T00:00:00Z')+i*86400000).toISOString().slice(0,10),used=held.filter(r=>r.check_in<=date&&r.check_out>date).reduce((n,r)=>n+r.rooms,0);try{const n=stayNight(room,date);return {...n,used,remaining:n.closed?0:Math.max(0,n.stock-used),priced:true};}catch{return {date,price:0,unitPrice:0,stock:0,used,remaining:0,closed:true,priced:false};}})};
 }
 async quote(body:unknown){const input=parse(staySelection,body);await this.expire();const q=await this.price(input);return {hotelId:input.hotelId,roomId:input.roomId,nights:q.nights.map(({stock,...n})=>n),subtotal:q.subtotal,originalTotal:q.originalTotal,discount:q.discount,total:q.total,currency:'VND'};}
 async create(body:unknown,actor?:string){
  const input=parse(booking,body),fingerprint=hash(JSON.stringify(actor?{input,actor}:input)),client=await this.db.pool.connect();
  try{await client.query('BEGIN');await client.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");const previous=(await client.query('SELECT code,request_hash FROM jinmemo_stay_bookings WHERE id=$1',[input.requestId])).rows[0];if(previous){if(previous.request_hash!==fingerprint)throw new ConflictException('Mã yêu cầu đã dùng với nội dung khác.');await client.query('COMMIT');return {code:previous.code,accessKey:input.accessKey};}await this.expire(client);
   const {requestId,accessKey,expectedTotal,paymentMethod,accepted,contact,...selection}=input,q=await this.price(selection,client,true);if(q.total!==expectedTotal)throw new ConflictException('Giá phòng vừa thay đổi. Kiểm tra lại giá trước khi đặt.');
   let preference:unknown;if(q.total>0){if(online(paymentMethod))await this.payments.assertProvider(paymentMethod);else preference=await this.manual.select(paymentMethod,client);}
   const expires=online(paymentMethod)&&q.total>0?new Date(Date.now()+30*60000):null,code='JH'+randomBytes(5).toString('hex').toUpperCase(),en=input.locale==='en',hotel=q.property,room=q.room;
   const data={...selection,costSnapshot:snapshotStayCost(room,q.nights.map(n=>n.date),input.rooms),contact,paymentMethod,manualPreference:preference,paymentStatus:q.total===0?'PAID':'UNPAID',paidAmount:0,total:q.total,subtotal:q.subtotal,originalTotal:q.originalTotal,voucherDiscount:q.discount,voucherId:q.voucherId,voucherCode:input.voucherCode,nights:q.nights.map(({stock,remaining,...n})=>n),hotelName:en&&hotel.nameEn?hotel.nameEn:hotel.name,roomName:en&&room.nameEn?room.nameEn:room.name,destination:en&&hotel.destinationEn?hotel.destinationEn:hotel.destination,address:en&&hotel.addressEn?hotel.addressEn:hotel.address,mapUrl:hotel.mapUrl,policy:en&&hotel.policyEn?hotel.policyEn:hotel.policy,checkInTime:hotel.checkInTime,checkOutTime:hotel.checkOutTime,operatorNote:''};
   await client.query('INSERT INTO jinmemo_stay_bookings(id,code,hotel_id,room_id,check_in,check_out,rooms,access_hash,secret,request_hash,data,expires_at)VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[requestId,code,input.hotelId,input.roomId,input.checkIn,input.checkOut,input.rooms,hash(accessKey),await this.mail.encrypt(accessKey),fingerprint,JSON.stringify(data),expires]);
   if(actor)await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.booking.create',requestId]);
   await enqueueStayMail(client,requestId,'CREATED',1);await client.query('INSERT INTO jinmemo_admin_notifications(kind,code,href)VALUES($1,$2,$3)',['STAY',code,'/admin/booking/don-phong?code='+code]);await client.query('COMMIT');return {code,accessKey};
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 async lookup(body:unknown){const input=parse(lookup,body);await this.expire();const row=(await this.db.pool.query('SELECT * FROM jinmemo_stay_bookings WHERE code=$1',[input.code])).rows[0];if(!row||!(input.accessKey?hash(input.accessKey)===row.access_hash:input.email?.trim().toLowerCase()===row.data.contact.email.toLowerCase()))throw new NotFoundException('Không tìm thấy đơn phòng.');const {voucherId,operatorNote,costSnapshot,hotelConfirmation,guestInstructions,guestInstructionsEn,hotelConfirmedAt,...safe}=row.data,data={...safe,confirmation:visibleStayConfirmation(row.status,row.data)};return {code:row.code,bookingStatus:row.status,paymentStatus:row.data.paymentStatus,expiresAt:row.expires_at,total:row.data.total,data,version:row.version};}
 async printConfirmation(body:unknown){
  const input=parse(lookup,body);await this.expire();const row=(await this.db.pool.query('SELECT code,status,version,data,access_hash FROM jinmemo_stay_bookings WHERE code=$1',[input.code])).rows[0];
  if(!row||!(input.accessKey?hash(input.accessKey)===row.access_hash:input.email?.trim().toLowerCase()===row.data.contact.email.toLowerCase()))throw new NotFoundException('Không tìm thấy đơn phòng.');
  return stayConfirmationSheet(row);
 }
 async adminConfirmation(id:string){parse(z.uuid(),id);await this.expire();const row=(await this.db.pool.query('SELECT code,status,version,data FROM jinmemo_stay_bookings WHERE id=$1',[id])).rows[0];if(!row)throw new NotFoundException('Không tìm thấy đơn phòng.');return stayConfirmationSheet(row);}
 async finance(raw:unknown){
  const today=stayToday(),input=parse(z.object({from:stayDate.default(today.slice(0,7)+'-01'),to:stayDate.default(today)}).strict(),raw),days=(Date.parse(input.to+'T00:00:00Z')-Date.parse(input.from+'T00:00:00Z'))/86400000;
  if(days<0||days>365)throw new BadRequestException('Chọn khoảng ngày đặt hợp lệ, tối đa 366 ngày.');
  await this.expire();const from=new Date(input.from+'T00:00:00+07:00'),to=new Date(Date.parse(input.to+'T00:00:00+07:00')+86400000);
  const rows=(await this.db.pool.query('SELECT status,data FROM jinmemo_stay_bookings WHERE created_at>=$1 AND created_at<$2',[from,to])).rows;
  return {...summarizeStayFinance(rows),from:input.from,to:input.to};
 }
 async bookings(raw:unknown){
  const input=parse(stayBookingFilters.extend({page:z.coerce.number().int().min(1).max(100000).default(1)}).strict(),raw);
  await this.expire();const {sql,params}=stayBookingWhere(input),client=await this.db.pool.connect();
  try{await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
   const total=Number((await client.query('SELECT COUNT(*) AS total FROM jinmemo_stay_bookings'+sql,params)).rows[0].total),page=Math.min(input.page,Math.max(1,Math.ceil(total/30)));
   const order=stayBookingOrder(input.mode);
   const data=(await client.query('SELECT id,code,hotel_id,room_id,check_in,check_out,rooms,status,data,expires_at,version,created_at FROM jinmemo_stay_bookings'+sql+' ORDER BY '+order+' LIMIT 30 OFFSET $'+(params.length+1),[...params,(page-1)*30])).rows;
   const summaryParams:unknown[]=[input.day],summaryWhere=input.hotelId?' WHERE hotel_id=$2':'';
   if(input.hotelId)summaryParams.push(input.hotelId);
   const summary=(await client.query('SELECT '+stayWorkModes.map(mode=>'COUNT(CASE WHEN '+stayWorkCondition(mode,'$1')+' THEN 1 END) AS "'+mode+'"').join(',')+' FROM jinmemo_stay_bookings'+summaryWhere,summaryParams)).rows[0];
   const counts=Object.fromEntries(stayWorkModes.map(mode=>[mode,Number(summary[mode]||0)]));
   const mails=data.length?(await client.query('SELECT id,booking_id,event,status,last_error,created_at,sent_at FROM jinmemo_stay_mail WHERE booking_id IN ('+data.map((_,index)=>'$'+(index+1)).join(',')+') ORDER BY created_at DESC LIMIT 300',data.map(row=>row.id))).rows:[];
   await client.query('COMMIT');return {data:data.map(row=>({...row,mail:mails.filter(m=>m.booking_id===row.id).slice(0,10)})),total,page,pageSize:30,counts,day:input.day};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 async activity(id:string,raw:unknown){
  parse(z.uuid(),id);const input=parse(z.object({page:z.coerce.number().int().min(1).max(100000).default(1)}).strict(),raw),client=await this.db.pool.connect();
  try{await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
   const booking=(await client.query('SELECT code,created_at FROM jinmemo_stay_bookings WHERE id=$1',[id])).rows[0];if(!booking)throw new NotFoundException('Không tìm thấy đơn phòng.');
   const actions=Object.keys(stayActivityLabels),where=' WHERE a.entity_id=$1 AND a.action IN ('+actions.map((_,i)=>'$'+(i+2)).join(',')+')',params=[id,...actions];
   const total=Number((await client.query('SELECT COUNT(*) AS total FROM jinmemo_audit a'+where,params)).rows[0].total),page=Math.min(input.page,Math.max(1,Math.ceil(total/20)));
   const rows=(await client.query('SELECT a.id,a.action,a.admin_id,a.created_at,u.email FROM jinmemo_audit a LEFT JOIN jinmemo_admins u ON u.id=a.admin_id'+where+' ORDER BY a.created_at DESC,a.id DESC LIMIT 20 OFFSET $'+(params.length+1),[...params,(page-1)*20])).rows;
   await client.query('COMMIT');return {code:booking.code,createdAt:booking.created_at,data:rows.map(stayActivityRow),total,page,pageSize:20};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 async exportBookings(body:unknown,actor:string){
  const input=parse(stayBookingFilters.extend({includeFinance:z.boolean().default(false)}).strict(),body);await this.expire();const {sql,params}=stayBookingWhere(input),client=await this.db.pool.connect();
  try{await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
   const rows=(await client.query('SELECT code,created_at,check_in,check_out,rooms,status,data FROM jinmemo_stay_bookings'+sql+' ORDER BY '+stayBookingOrder(input.mode)+' LIMIT 5001',params)).rows;
   if(rows.length>5000)throw new BadRequestException('Có hơn 5.000 đơn phù hợp. Thu hẹp cơ sở, nhóm công việc, trạng thái hoặc từ khóa rồi xuất lại.');
   const csv=staysCsv(rows,input.includeFinance);
   await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.bookings.export',input.includeFinance?'with-finance':'booking-list']);await client.query('COMMIT');
   return {csv,count:rows.length,filename:'jinmemo-don-phong-'+stayToday()+(input.includeFinance?'-gia-von':'')+'.csv'};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 async act(id:string,body:unknown,actor:string){
  parse(z.uuid(),id);const input=parse(z.object({version:z.number().int().positive(),status:z.enum(states),operatorNote:z.string().trim().max(2000).optional(),...stayConfirmationFields}).strict(),body),client=await this.db.pool.connect();
  try{await client.query('BEGIN');await client.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");await this.expire(client);
   const row=(await client.query('SELECT * FROM jinmemo_stay_bookings WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!row||row.version!==input.version)throw new ConflictException('Đơn phòng vừa thay đổi. Tải lại.');
   const statusChanged=input.status!==row.status;if(statusChanged&&!transitions[row.status]?.includes(input.status))throw new ConflictException('Không thể chuyển trạng thái này.');
   if(input.status==='CHECKED_IN'&&row.data.paymentStatus!=='PAID')throw new ConflictException('Ghi nhận thu tiền trước khi nhận phòng.');
   const details={hotelConfirmation:input.hotelConfirmation??row.data.hotelConfirmation??'',guestInstructions:input.guestInstructions??row.data.guestInstructions??'',guestInstructionsEn:input.guestInstructionsEn??row.data.guestInstructionsEn??''},operatorNote=input.operatorNote??row.data.operatorNote??'';
   const detailsChanged=Object.entries(details).some(([key,value])=>value!==(row.data[key]||''));
   if(!statusChanged&&!detailsChanged&&operatorNote===(row.data.operatorNote||'')){await client.query('COMMIT');return {ok:true};}
   const data={...row.data,...details,operatorNote,...(statusChanged&&input.status==='CONFIRMED'?{hotelConfirmedAt:new Date().toISOString()}:{})};
   await client.query('UPDATE jinmemo_stay_bookings SET status=$1,data=$2,expires_at=$3,version=version+1 WHERE id=$4',[input.status,JSON.stringify(data),input.status==='CONFIRMED'?null:row.expires_at,id]);
   if(statusChanged||detailsChanged&&visibleStayConfirmation(input.status,data))await enqueueStayMail(client,id,statusChanged?input.status:'STATUS',row.version+1);
   for(const action of stayBookingActions(input.status,statusChanged,detailsChanged,operatorNote!==(row.data.operatorNote||'')))await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,action,id]);await client.query('COMMIT');return {ok:true};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 async collect(id:string,body:unknown,actor:string){parse(z.uuid(),id);const input=parse(z.object({expectedTotal:z.number().int().positive(),method:z.enum(['BANK','CASH']),reference:z.string().trim().max(150).default(''),requestId:z.uuid(),verified:z.literal(true)}).strict(),body),client=await this.db.pool.connect();try{await client.query('BEGIN');const state=await this.payments.locked(client,id),ref=input.method==='CASH'?'CASH:STAY:'+input.requestId:input.reference.toUpperCase();if(state.row.data.paymentReference===ref&&state.row.data.paymentStatus==='PAID'){await client.query('COMMIT');return {ok:true};}if(state.reason||state.total!==input.expectedTotal)throw new ConflictException(state.reason||'Số tiền đã thay đổi.');if(input.method==='BANK'&&ref.length<3)throw new BadRequestException('Nhập mã giao dịch ngân hàng.');await this.payments.credit(client,state,ref,actor,input.method);await client.query('COMMIT');return {ok:true};}catch(e){await client.query('ROLLBACK');if((e as {code?:string}).code==='23505')throw new ConflictException('Mã giao dịch đã được ghi thu.');throw e;}finally{client.release();}}
 async paymentStatus(code:string){if(!/^JH[A-F0-9]{10}$/.test(code))throw new BadRequestException('Mã đơn phòng không hợp lệ.');await this.expire();const row=(await this.db.pool.query('SELECT code,status,data FROM jinmemo_stay_bookings WHERE code=$1',[code])).rows[0];if(!row)throw new NotFoundException();return {code:row.code,bookingStatus:row.status,paymentStatus:row.data.paymentStatus,total:row.data.total};}
 async reminderSettings(){const settings=await readStayReminders(this.db.pool),smtp=(await this.db.pool.query("SELECT data FROM jinmemo_settings WHERE id='smtp'")).rows[0];return {...settings,smtpEnabled:!!smtp?.data.enabled};}
 async saveReminders(body:unknown,actor:string){
  const {version,...data}=parse(stayReminderInput,body),client=await this.db.pool.connect();
  try{await client.query('BEGIN');await client.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");const old=await readStayReminders(client);if(old.version!==version)throw new ConflictException('Thiết lập nhắc lịch vừa thay đổi. Tải lại trước khi lưu.');
   if(version)await client.query("UPDATE jinmemo_settings SET data=$1,version=version+1 WHERE id='stay-reminders'",[JSON.stringify(data)]);else await client.query("INSERT INTO jinmemo_settings(id,data)VALUES('stay-reminders',$1)",[JSON.stringify(data)]);
   await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.reminders.save','stay-reminders']);await client.query('COMMIT');return this.reminderSettings();
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 async vouchers(){return {data:(await this.db.pool.query('SELECT * FROM jinmemo_stay_vouchers ORDER BY code')).rows.map(row=>({...row.data,id:row.id,version:row.version}))};}
 async saveVoucher(body:unknown,actor:string){const input=parse(voucher,body),client=await this.db.pool.connect();try{await client.query('BEGIN');await client.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");const old=(await client.query('SELECT version FROM jinmemo_stay_vouchers WHERE id=$1 FOR UPDATE',[input.id])).rows[0];if(old?old.version!==input.version:input.version!==0)throw new ConflictException('Voucher đã thay đổi.');for(const id of input.hotelIds)if(!(await client.query('SELECT id FROM jinmemo_stays WHERE id=$1',[id])).rowCount)throw new BadRequestException('Cơ sở trong voucher không tồn tại.');const {version,...data}=input;if(old)await client.query('UPDATE jinmemo_stay_vouchers SET code=$1,data=$2,version=version+1 WHERE id=$3',[input.code,JSON.stringify(data),input.id]);else await client.query('INSERT INTO jinmemo_stay_vouchers(id,code,data)VALUES($1,$2,$3)',[input.id,input.code,JSON.stringify(data)]);await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.voucher.save',input.id]);await client.query('COMMIT');return {ok:true};}catch(e){await client.query('ROLLBACK');if((e as {code?:string}).code==='23505')throw new ConflictException('Mã voucher đã được dùng.');throw e;}finally{client.release();}}
 async resend(id:string,body:unknown,actor:string){parse(z.uuid(),id);const {requestId}=parse(z.object({requestId:z.uuid()}).strict(),body);if(!(await this.db.pool.query('SELECT id FROM jinmemo_stay_bookings WHERE id=$1',[id])).rowCount)throw new NotFoundException();const client=await this.db.pool.connect();try{await client.query('BEGIN');const result=await client.query("INSERT INTO jinmemo_stay_mail(id,booking_id,event)VALUES($1,$2,'STATUS') ON CONFLICT(id) DO NOTHING RETURNING id",['RESEND:'+requestId,id]);if(result.rowCount)await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'stay.mail.resend',id]);await client.query('COMMIT');return {ok:true};}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}
}
@Controller('stays')class PublicStaysController{
 private readonly limit=new RequestLimit();constructor(private readonly stays:StaysService){}
 @Get()async catalog(@Query('lang')lang?:string){return {data:await this.stays.catalog(lang)};}
 @Get(':slug')async detail(@Param('slug')slug:string,@Query('lang')lang?:string){return {data:await this.stays.detail(slug,lang)};}
 @Post('search')search(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){this.limit.check(req,res,'stay-search',120);res.setHeader('Cache-Control','no-store');return this.stays.search(body);}
 @Post('availability')availability(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){this.limit.check(req,res,'stay-availability',90);res.setHeader('Cache-Control','no-store');return this.stays.availability(body);}
 @Post('quote')quote(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){this.limit.check(req,res,'stay-quote',120);res.setHeader('Cache-Control','no-store');return this.stays.quote(body);}
 @Post('confirmation')confirmation(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){this.limit.check(req,res,'stay-confirmation',60);res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');return this.stays.printConfirmation(body);}
 @Post('lookup')lookup(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){this.limit.check(req,res,'stay-lookup',120);res.setHeader('Cache-Control','private, no-store');return this.stays.lookup(body);}
 @Post()create(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){this.limit.check(req,res,'stay-create',20);if(req.headers['x-jinmemo-stay']!=='1'||req.headers.origin!==new URL(process.env.PUBLIC_BASE_URL||'http://localhost:3000').origin)throw new ForbiddenException('Nguồn yêu cầu không hợp lệ.');res.setHeader('Cache-Control','private, no-store');return this.stays.create(body);}
}
@Controller('admin/stays')@UseGuards(AdminGuard)class AdminStaysController{
 constructor(private readonly stays:StaysService){}
 @Get()async properties(@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return {data:await this.stays.properties()};}
 @Post()save(@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.save(body,req.admin.id);}
 @Post(':id/delete')remove(@Param('id')id:string,@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.remove(id,body,req.admin.id);}
 @Get(':id/calendar')calendar(@Param('id')id:string,@Query()query:unknown,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.calendar(id,query);}
 @Get('finance')finance(@Query()query:unknown,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.finance(query);}
 @Get('bookings')bookings(@Query()query:unknown,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.bookings(query);}
 @Get('bookings/:id/activity')activity(@Param('id')id:string,@Query()query:unknown,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.activity(id,query);}
 @Get('bookings/:id/confirmation')confirmation(@Param('id')id:string,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');return this.stays.adminConfirmation(id);}
 @Post('bookings/export')exportBookings(@Body()body:unknown,@Req()req:Request&{admin:{id:string}},@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.exportBookings(body,req.admin.id);}
 @Post('bookings/quote')quoteBooking(@Body()body:unknown,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.quote(body);}
 @Post('bookings/new')createBooking(@Body()body:unknown,@Req()req:Request&{admin:{id:string}},@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.create(body,req.admin.id);}
 @Post('bookings/:id')act(@Param('id')id:string,@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.act(id,body,req.admin.id);}
 @Post('bookings/:id/collect')collect(@Param('id')id:string,@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.collect(id,body,req.admin.id);}
 @Post('bookings/:id/email')email(@Param('id')id:string,@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.resend(id,body,req.admin.id);}
 @Get('payment-status/:code')paymentStatus(@Param('code')code:string,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.paymentStatus(code);}
 @Get('reminders')reminders(@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.stays.reminderSettings();}
 @Post('reminders')saveReminders(@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.saveReminders(body,req.admin.id);}
 @Get('vouchers')vouchers(){return this.stays.vouchers();}
 @Post('vouchers')voucher(@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.stays.saveVoucher(body,req.admin.id);}
}
@Module({imports:[AuthModule,MediaModule,MailModule,PaymentsModule],providers:[StaysService],controllers:[PublicStaysController,AdminStaysController]})export class StaysModule{}
