import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {stayProperty} from './stay-pricing';
import {stayRoomOffers} from './stay-availability';

test('room offers require every night, respect capacity/closure/year rates and expose only public totals',()=>{
 const roomId=randomUUID(),hotel=stayProperty.parse({id:randomUUID(),version:0,slug:'offers-test',name:'Stay',destination:'Hoi An',address:'12 Hoi An',status:'PUBLISHED',rooms:[{id:roomId,name:'Double',price:500000,cost:123456,stock:3,maxGuests:3,maxAdults:2,maxChildren:1,active:true,discount:{type:'PERCENT',value:10},rates:[{id:randomUUID(),from:'2099-06-02',to:'2099-06-02',price:700000,note:'PRIVATE SUPPLIER NOTE'}]}]});
 const choice={hotelId:hotel.id,checkIn:'2099-06-01',checkOut:'2099-06-03',rooms:2,adults:4,children:2,locale:'vi' as const};
 const offer=stayRoomOffers(hotel,choice,[])[0];assert.deepEqual(offer,{roomId,available:true,total:2160000,originalTotal:2400000,nights:2});assert.doesNotMatch(JSON.stringify(offer),/cost|123456|SUPPLIER|stock|note/);
 const held={hotel_id:hotel.id,room_id:roomId,check_in:'2099-06-02',check_out:'2099-06-03',rooms:2};assert.equal(stayRoomOffers(hotel,choice,[held])[0].reason,'SOLD_OUT');
 assert.equal(stayRoomOffers(hotel,choice,[{...held,check_in:'2099-05-30',check_out:'2099-06-01'}])[0].available,true,'checkout frees the room for a same-day arrival');
 assert.equal(stayRoomOffers(hotel,choice,[{...held,hotel_id:randomUUID()}])[0].available,true);
 const capacity=stayRoomOffers(hotel,{...choice,adults:5},[])[0];assert.equal(capacity.reason,'CAPACITY');assert.deepEqual(capacity.suggestion,{rooms:3,total:3240000});assert.equal(stayRoomOffers(hotel,{...choice,adults:5},[held])[0].suggestion,undefined,'never recommend rooms missing on any night');assert.equal(stayRoomOffers(hotel,{...choice,adults:100},[])[0].suggestion,undefined,'stay within the booking limit of 20 rooms');
 hotel.rooms[0].maxChildren=0;assert.equal(stayRoomOffers(hotel,choice,[])[0].reason,'NO_CHILDREN');hotel.rooms[0].maxChildren=1;
 hotel.rooms[0].saleTo='2099-06-01';assert.equal(stayRoomOffers(hotel,choice,[])[0].reason,'NO_RATE');hotel.rooms[0].saleTo=undefined;
 hotel.rooms[0].rates.push({id:randomUUID(),from:'2099-06-02',to:'2099-06-02',closed:true,weekdays:[],priority:50,note:'PRIVATE'});assert.equal(stayRoomOffers(hotel,choice,[])[0].reason,'CLOSED');
 hotel.rooms[0].rates.push({id:randomUUID(),from:'2099-06-02',to:'2099-06-02',closed:false,weekdays:[],priority:100,note:''});assert.equal(stayRoomOffers(hotel,choice,[])[0].available,true,'a higher-priority reopening also applies to the public cards');
 hotel.minNights=3;assert.equal(stayRoomOffers(hotel,choice,[])[0].reason,'MIN_NIGHTS');hotel.minNights=1;hotel.maxNights=1;assert.equal(stayRoomOffers(hotel,choice,[])[0].reason,'MAX_NIGHTS');hotel.maxNights=30;
 assert.equal(stayRoomOffers(hotel,{...choice,checkIn:'2000-01-01',checkOut:'2000-01-02'},[])[0].reason,'PAST_DATE');
 hotel.rooms[0].active=false;assert.deepEqual(stayRoomOffers(hotel,choice,[]),[]);
});

test('public room availability matches search and quote, excludes cancelled/expired stock and never creates a hold',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://stay-offers.example.test';process.env.ADMIN_EMAIL='offers@example.test';process.env.ADMIN_PASSWORD='offers-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{
  await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';let cookie='';
  const call=(path:string,body?:unknown,admin=false)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:process.env.PUBLIC_BASE_URL!,'X-JinMemo-Admin':'1','X-JinMemo-Stay':'1',...(admin?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
  const flags=await(await call('/admin/features',undefined,true)).json();assert.equal((await call('/admin/features',{...flags,staysEnabled:true},true)).status,201);
  const hotelId=randomUUID(),roomId=randomUUID(),closedId=randomUUID(),noRateId=randomUUID(),inactiveId=randomUUID(),room={name:'Double',price:500000,cost:123456,stock:2,maxGuests:3,maxAdults:2,maxChildren:1,active:true,discount:{type:'PERCENT',value:10}};
  assert.equal((await call('/admin/stays',{id:hotelId,version:0,slug:'room-offers',name:'Room offers hotel',destination:'Hoi An',address:'12 Fixture Street',status:'PUBLISHED',rooms:[{...room,id:roomId},{...room,id:closedId,rates:[{id:randomUUID(),from:'2099-06-02',to:'2099-06-02',closed:true,note:'PRIVATE RATE NOTE'}]},{...room,id:noRateId,saleTo:'2099-05-31'},{...room,id:inactiveId,active:false}]},true)).status,201);
  const choice={hotelId,checkIn:'2099-06-01',checkOut:'2099-06-03',rooms:1,adults:2,children:0,locale:'en'},get=async(extra={})=>{const response=await call('/stays/availability',{...choice,...extra});assert.equal(response.status,201,await response.clone().text());assert.equal(response.headers.get('cache-control'),'no-store');return response.json();};
  let result=await get();assert.equal(result.offers.length,3);assert.equal(result.offers[0].total,900000);assert.equal(result.offers.find((r:any)=>r.roomId===closedId).reason,'CLOSED');assert.equal(result.offers.find((r:any)=>r.roomId===noRateId).reason,'NO_RATE');
  const quote=await(await call('/stays/quote',{...choice,roomId})).json();assert.equal(result.offers[0].total,quote.total);
  const {hotelId:ignored,...search}=choice;const found=await(await call('/stays/search',search)).json();assert.equal(found.items[0].searchTotal,quote.total);assert.equal(found.items[0].searchRoomId,roomId);
  const requestId=randomUUID(),accessKey=randomBytes(32).toString('hex');assert.equal((await call('/stays',{...choice,roomId,requestId,accessKey,expectedTotal:900000,paymentMethod:'PAY_LATER',accepted:true,contact:{name:'PRIVATE GUEST',phone:'0901234567',email:'private-guest@example.test',note:'PRIVATE NOTE'}})).status,201);
  const before=(await pool.query('SELECT id,status,version,data FROM jinmemo_stay_bookings')).rows;
  result=await get({rooms:2,adults:4});assert.equal(result.offers[0].reason,'SOLD_OUT');assert.doesNotMatch(JSON.stringify(result),/PRIVATE|private-guest|123456|cost|secret|accessKey|stock|note/);assert.deepEqual((await pool.query('SELECT id,status,version,data FROM jinmemo_stay_bookings')).rows,before);
  assert.equal((await call('/admin/stays/bookings/'+requestId,{version:1,status:'CANCELLED'},true)).status,201);assert.equal((await get({rooms:2,adults:4})).offers[0].available,true);
  await pool.query("UPDATE jinmemo_stay_bookings SET status='PENDING',expires_at=$1 WHERE id=$2",[new Date(0),requestId]);assert.equal((await get({rooms:2,adults:4})).offers[0].available,true);assert.equal((await pool.query('SELECT status FROM jinmemo_stay_bookings WHERE id=$1',[requestId])).rows[0].status,'EXPIRED');
  for(const extra of [{checkIn:'2099-02-30'},{checkOut:'2099-06-01'},{rooms:0},{hotelId:'bad'},{voucherCode:'NOPE'},{roomId}])assert.equal((await call('/stays/availability',{...choice,...extra})).status,400);
  assert.equal((await call('/stays/availability',{...choice,hotelId:randomUUID()})).status,404);
  const feature=await(await call('/admin/features',undefined,true)).json();assert.equal((await call('/admin/features',{...feature,staysEnabled:false},true)).status,201);assert.equal((await call('/stays/availability',choice)).status,404);
 }finally{await app.close();}
});
