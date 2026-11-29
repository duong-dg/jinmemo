import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {newDb,DataType} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {StaysService} from './stays.module';

test('hotel worklist counts all pages, filters literal contact search and keeps overdue/current tasks separate',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://hotel-worklist.example.test';process.env.ADMIN_EMAIL='worklist@example.test';process.env.ADMIN_PASSWORD='worklist-fixture-password';
 const memory=newDb({noAstCoverageCheck:true});memory.public.registerFunction({name:'strpos',args:[DataType.text,DataType.text],returns:DataType.integer,implementation:(value:string,query:string)=>value.indexOf(query)+1});
 const pool=new(memory.adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{
  await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';let cookie='';
  const call=(path:string,body?:unknown,admin=false,origin=process.env.PUBLIC_BASE_URL!)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:origin,'X-JinMemo-Admin':'1',...(admin?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  assert.equal((await call('/admin/stays/bookings')).status,401);cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
  const stays=module.get(StaysService),hotelA=randomUUID(),hotelB=randomUUID(),roomId=randomUUID();
  for(const id of [hotelA,hotelB])await stays.save({id,version:0,slug:'worklist-'+id,name:'Fixture '+id,destination:'Hoi An',address:'12 Fixture Street',status:'PUBLISHED',rooms:[{id:roomId,name:'Double',price:500000,stock:100,maxGuests:2,maxAdults:2,maxChildren:0,active:true}]},'fixture');
  const seed=async(status:string,checkIn:string,checkOut:string,hotelId=hotelA,extra:Record<string,unknown>={})=>{const id=randomUUID();await pool.query('INSERT INTO jinmemo_stay_bookings(id,code,hotel_id,room_id,check_in,check_out,rooms,status,access_hash,secret,request_hash,data,expires_at)VALUES($1,$2,$3,$4,$5,$6,1,$7,$8,$9,$10,$11,$12)',[id,'JH'+randomBytes(5).toString('hex').toUpperCase(),hotelId,roomId,checkIn,checkOut,status,'private-hash','private-secret','private-request',JSON.stringify({hotelName:'Fixture',roomName:'Double',nights:[],total:500000,adults:2,children:0,paymentStatus:'UNPAID',contact:{name:'Guest',phone:'0901234567',email:'guest@example.test'},...extra}),extra.expired?new Date(0):null]);return id;};
  const today=await seed('PENDING','2099-06-02','2099-06-04',hotelA,{contact:{name:'Guest_%_literal',phone:'0901234567',email:'arrival@example.test'}}),late=await seed('CONFIRMED','2099-06-01','2099-06-04');await seed('CONFIRMED','2099-06-03','2099-06-05');
  const due=await seed('CHECKED_IN','2099-06-01','2099-06-02'),lateDeparture=await seed('CHECKED_IN','2099-05-31','2099-06-01');await seed('CHECKED_IN','2099-06-01','2099-06-03');
  for(const status of ['CANCELLED','EXPIRED','COMPLETED'])await seed(status,'2099-06-02','2099-06-04');
  const expired=await seed('PENDING','2099-06-02','2099-06-04',hotelA,{expired:true});
  for(let i=0;i<35;i++)await seed('PENDING','2099-06-10','2099-06-12');
  await seed('CONFIRMED','2099-06-02','2099-06-04',hotelB);await seed('CHECKED_IN','2099-06-01','2099-06-02',hotelB);
  const get=async(filters:Record<string,string>={})=>{const response=await call('/admin/stays/bookings?'+new URLSearchParams({day:'2099-06-02',hotelId:hotelA,...filters}),undefined,true);assert.equal(response.status,200,await response.clone().text());assert.equal(response.headers.get('cache-control'),'private, no-store');return response.json();};
  const all=await get();assert.equal(all.total,45);assert.equal(all.data.length,30);assert.deepEqual(all.counts,{ALL:45,ARRIVALS:2,IN_HOUSE:3,DEPARTURES:2,UNCONFIRMED:36});assert.doesNotMatch(JSON.stringify(all),/private-secret|access_hash|request_hash/);
  assert.equal((await pool.query('SELECT status FROM jinmemo_stay_bookings WHERE id=$1',[expired])).rows[0].status,'EXPIRED');
  const arrivals=await get({mode:'ARRIVALS'});assert.deepEqual(arrivals.data.map((r:any)=>r.id),[late,today]);assert.equal(arrivals.total,2);
  const departure=await get({mode:'DEPARTURES'});assert.deepEqual(departure.data.map((r:any)=>r.id),[lateDeparture,due]);assert.equal(departure.total,2);
  assert.equal((await get({mode:'IN_HOUSE'})).total,3);assert.equal((await get({mode:'ARRIVALS',day:'2099-06-03'})).total,3);
  const search=await get({mode:'ARRIVALS',q:'%_'});assert.equal(search.total,1);assert.equal(search.data[0].id,today);assert.equal(search.counts.ARRIVALS,2,'summary is not reduced to the search result');assert.equal((await get({q:'ARRIVAL@EXAMPLE.TEST'})).total,1);
  assert.equal((await get({mode:'ARRIVALS',status:'CONFIRMED'})).data[0].id,late);
  const pageOne=await get({mode:'UNCONFIRMED'}),pageTwo=await get({mode:'UNCONFIRMED',page:'999'});assert.equal(pageOne.total,36);assert.equal(pageTwo.page,2);assert.equal(pageTwo.data.length,6);assert.equal(pageTwo.counts.UNCONFIRMED,36);assert.ok(pageTwo.data.every((r:any)=>!pageOne.data.some((p:any)=>p.id===r.id)));
  assert.deepEqual((await get({hotelId:hotelB})).counts,{ALL:2,ARRIVALS:1,IN_HOUSE:1,DEPARTURES:1,UNCONFIRMED:0});
  for(const bad of [{mode:'INVALID'},{day:'2099-02-30'},{hotelId:'bad-id'},{page:'0'}] as Record<string,string>[])assert.equal((await call('/admin/stays/bookings?'+new URLSearchParams(bad),undefined,true)).status,400);
  assert.equal((await call('/admin/stays/bookings',undefined,true)).status,200,'old clients can omit all new filters');
  const beforeExport=(await pool.query('SELECT id,status,version,data FROM jinmemo_stay_bookings ORDER BY id')).rows;
  assert.equal((await call('/admin/stays/bookings/export',{})).status,401);
  assert.equal((await call('/admin/stays/bookings/export',{},true,'https://evil.example')).status,403);
  const filters={day:'2099-06-02',hotelId:hotelA,mode:'UNCONFIRMED'},exportResponse=await call('/admin/stays/bookings/export',filters,true);
  assert.equal(exportResponse.status,201,await exportResponse.clone().text());assert.equal(exportResponse.headers.get('cache-control'),'private, no-store');
  const exported=await exportResponse.json();assert.equal(exported.count,36);assert.ok(pageTwo.data.every((row:any)=>exported.csv.includes(row.code)),'export includes filtered rows beyond page one');assert.match(exported.filename,/^jinmemo-don-phong-\d{4}-\d{2}-\d{2}\.csv$/);assert.doesNotMatch(exported.csv,/Giá vốn|Lãi gộp|private-secret|access_hash|request_hash/);
  const withFinance=await(await call('/admin/stays/bookings/export',{...filters,includeFinance:true},true)).json();assert.equal(withFinance.count,36);assert.ok(withFinance.csv.includes('Giá vốn đã chốt'));assert.ok(withFinance.csv.includes('Chưa đủ giá vốn'));
  assert.equal((await(await call('/admin/stays/bookings/export',{...filters,q:'no-matching-guest'},true)).json()).count,0);
  for(const bad of [{page:2},{day:'2099-02-30'},{includeFinance:'true'},{mode:'BAD'},{hotelId:'invalid'},{q:'x'.repeat(121)}])assert.equal((await call('/admin/stays/bookings/export',bad,true)).status,400);
  assert.deepEqual((await pool.query('SELECT id,status,version,data FROM jinmemo_stay_bookings ORDER BY id')).rows,beforeExport,'export does not update old orders or money');
  assert.equal((await pool.query("SELECT id FROM jinmemo_audit WHERE action='stay.bookings.export'")).rows.length,3);
 }finally{await app.close();}
});

test('hotel export rejects more than 5000 rows without returning a partial file or recording a successful export',async()=>{
 let released=false,audited=false,rolledBack=false;
 const client={query:async(sql:string)=>{if(sql==='ROLLBACK')rolledBack=true;if(sql.startsWith('INSERT INTO jinmemo_audit'))audited=true;return {rows:sql.startsWith('SELECT code,created_at')?Array(5001).fill({}):[]};},release(){released=true;}};
 const service=new StaysService({pool:{query:async()=>({rows:[]}),connect:async()=>client}} as any,{} as any,{} as any,{} as any,{} as any,{} as any);
 await assert.rejects(service.exportBookings({},'fixture'),/5.000/);assert.equal(audited,false);assert.equal(rolledBack,true);assert.equal(released,true);
});
