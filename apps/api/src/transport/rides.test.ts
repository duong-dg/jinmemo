import 'reflect-metadata';
import {test} from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {newDb} from 'pg-mem';import {Test} from '@nestjs/testing';import {AppModule} from '../app.module';import {planSchema} from './planning.schema';import {checkReturnTime,checkRideDate,splitShare,RidesService} from './rides.module';
test('calendar and equal shares reject invalid dates and conserve every dong',()=>{assert.throws(()=>checkRideDate('2099-02-30','09:00'));assert.throws(()=>checkRideDate('2020-01-01','09:00'));assert.doesNotThrow(()=>checkRideDate('2099-06-01','09:00'));for(const total of [300000,300001,300002,400001])for(const size of [2,3,4]){const parts=Array.from({length:size},(_,i)=>splitShare(total,size,i,1));assert.equal(parts.reduce((n,x)=>n+x,0),total);assert.ok(Math.max(...parts)-Math.min(...parts)<=1);}});
test('only configured positive base fares are searchable, even when a ward has an extra charge',async()=>{const plan=planSchema.parse({enabled:true,vehicles:[{id:'v',name:'Car',seats:3}],areas:[{id:'ha',name:'Hội An'},{id:'dn',name:'Đà Nẵng'},{id:'ward',name:'Ward',parentId:'dn',surcharges:{v:50000}},{id:'other',name:'Not served'}],fares:[{id:'f',from:'ha',to:'dn',vehicleId:'v',sharedEnabled:true,privatePrice:0,seatPrice:0}],trips:[],requests:[]});const service=new RidesService({} as any);service.plan=async()=>plan;const input={from:'ha',to:'ward',passengers:1,date:'2099-06-01',time:'10:00',flexMinutes:0 as const,mode:'PRIVATE' as const};assert.deepEqual(await service.offers(plan,input),[]);assert.deepEqual((await service.catalog()).data.areas,[]);plan.fares[0].privatePrice=300000;assert.equal((await service.offers(plan,input))[0].total,350000);assert.deepEqual((await service.catalog()).data.areas.map(a=>a.id),['ha','dn','ward']);});
test('customers create and fill shared groups; section saves do not overwrite each other; notification reads preserve newer events',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://ride.example.test';process.env.ADMIN_EMAIL='ride@example.test';process.env.ADMIN_PASSWORD='ride-fixture-password';const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),mod=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=mod.createNestApplication();app.setGlobalPrefix('api/v1');
 try{await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1',call=(path:string,body?:unknown,cookie='',origin=process.env.PUBLIC_BASE_URL!,headers=true)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:origin,...(headers?{'X-JinMemo-Ride':'1','X-JinMemo-Admin':'1'}:{}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const login=await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD}),cookie=login.headers.get('set-cookie')!.split(';')[0];const plan=planSchema.parse({enabled:true,note:'Ghi chú chung',noteEn:'Common transfer notes',vehicles:[{id:'v4',name:'Xe4',englishName:'4-seat car',seats:3,sharedSizes:[2]},{id:'v7',name:'Xe7',seats:6,sharedSizes:[3,4]}],areas:[{id:'ha',name:'Hội An'},{id:'dn',name:'Đà Nẵng'},{id:'center',name:'Trung tâm',parentId:'dn',central:true}],fares:[{id:'f4',from:'ha',to:'dn',vehicleId:'v4',sharedEnabled:true,privatePrice:300001,seatPrice:0,durationMinutes:60},{id:'f7',from:'ha',to:'dn',vehicleId:'v7',sharedEnabled:true,privatePrice:400000,seatPrice:0}],trips:[],requests:[]});let res=await call('/admin/transport-plan',{version:0,plan},cookie);assert.equal(res.status,201,await res.clone().text());assert.equal((await call('/admin/notifications')).status,401);
 const catalogResponse=await(await call('/rides')).json();assert.deepEqual(catalogResponse.data.sharedScopes.find((s:any)=>s.vehicleId==='v4').sharedSizes,[2]);assert.deepEqual(catalogResponse.data.sharedScopes.find((s:any)=>s.vehicleId==='v7').sharedSizes,[3,4]);
 const initial=await(await call('/admin/transport-plan',undefined,cookie)).json(),vehicles=structuredClone(plan.vehicles);res=await call('/admin/transport-plan/sections/settings',{version:initial.sectionVersions.settings,settings:{enabled:true,note:'Ghi chú cho mọi xe',noteEn:'Shared notes for every vehicle'}},cookie);assert.equal(res.status,201,await res.clone().text());vehicles[0].name='Xe 4 mới';res=await call('/admin/transport-plan/sections/vehicles',{version:initial.sectionVersions.vehicles,rows:vehicles,enabled:true},cookie);assert.equal(res.status,201,await res.clone().text());const areas=structuredClone(plan.areas);areas[0].name='Hội An mới';res=await call('/admin/transport-plan/sections/areas',{version:initial.sectionVersions.areas,rows:areas},cookie);assert.equal(res.status,201);const saved=await res.json();assert.equal(saved.plan.vehicles[0].name,'Xe 4 mới');assert.equal(saved.plan.noteEn,'Shared notes for every vehicle','editing vehicles never overwrites common English notes');assert.equal((await call('/admin/transport-plan/sections/vehicles',{version:initial.sectionVersions.vehicles,rows:plan.vehicles},cookie)).status,409);
 const query={from:'ha',to:'dn',passengers:1,date:'2099-06-01',time:'10:00',flexMinutes:0,mode:'SHARED'};const english=(await(await call('/rides/quotes',{...query,locale:'en'})).json()).data;assert.equal(english[0].name,'4-seat car');assert.equal(english[0].note,'Shared notes for every vehicle');let quotes=(await(await call('/rides/quotes',query)).json()).data;assert.equal(quotes.length,3);const first=quotes.find((q:any)=>q.vehicleId==='v4');assert.equal(first.total,150001);assert.equal(first.poolId,null);assert.deepEqual(quotes.filter((q:any)=>q.vehicleId==='v7').map((q:any)=>q.shareSize),[3,4]);const input={...query,to:'center',requestKey:randomUUID(),vehicleId:'v4',shareSize:2,expectedTotal:first.total,contact:{name:'Khách A',phone:'0901234567',email:'customer@example.test'},pickup:'123 Hội An',dropoff:'123 Đà Nẵng',note:''};assert.equal((await call('/rides',input,'','https://evil.test')).status,403);assert.equal((await call('/rides',{...input,expectedTotal:1})).status,409);for(const contact of [{...input.contact,phone:'12345678'},{...input.contact,email:'wrong@@gmail.com'}])await assert.rejects(()=>mod.get(RidesService).create({...input,contact}),(error:any)=>error.getStatus()===400);res=await call('/rides',input);assert.equal(res.status,201,await res.clone().text());const created=await res.json();assert.deepEqual(await(await call('/rides',input)).json(),created);let a=(await pool.query('SELECT * FROM jinmemo_ride_bookings')).rows[0];assert.equal(a.status,'WAITING_MATCH');assert.ok(a.trip_id);assert.equal(a.data.to,'center');assert.equal((await pool.query('SELECT to_id FROM jinmemo_ride_pools')).rows[0].to_id,'dn');assert.equal((await pool.query('SELECT * FROM jinmemo_ride_pools')).rowCount,1);assert.equal((await call('/rides/status',{code:created.code,requestKey:randomUUID()})).status,404);
 quotes=(await(await call('/rides/quotes',query)).json()).data;const join=quotes.find((q:any)=>q.vehicleId==='v4');assert.equal(join.poolId,a.trip_id);assert.equal(join.remaining,1);assert.equal(join.total,150000);const second={...input,to:'dn',requestKey:randomUUID(),poolId:join.poolId,expectedTotal:join.total,contact:{...input.contact,name:'Khách B'}};res=await call('/rides',second);assert.equal(res.status,201,await res.clone().text());assert.equal((await pool.query('SELECT status FROM jinmemo_ride_pools')).rows[0].status,'LOCKED');let members=(await pool.query('SELECT * FROM jinmemo_ride_bookings')).rows;assert.ok(members.every((b:any)=>b.status==='MATCHED'));assert.equal(members.reduce((n:number,b:any)=>n+b.data.total,0),300001);assert.equal((await call('/rides',{...second,requestKey:randomUUID()})).status,409,'explicit full group cannot be overbooked');assert.equal((await pool.query('SELECT * FROM jinmemo_ride_bookings')).rowCount,2);
 const tracking=await(await call('/rides/status',{code:created.code,requestKey:input.requestKey})).json();assert.equal(tracking.status,'MATCHED');assert.equal(tracking.pool.used,2);assert.ok(!JSON.stringify(tracking).includes('Khách B'));
 let inbox=await(await call('/admin/notifications',undefined,cookie)).json();assert.equal(inbox.car,2);await pool.query('INSERT INTO jinmemo_admin_notifications(kind,code,href)VALUES($1,$2,$3)',['TICKET','TEST-TICKET','/admin/don-hang']);inbox=await(await call('/admin/notifications',undefined,cookie)).json();await call('/admin/notifications/read',{cursor:inbox.cursor,kind:'TICKET'},cookie);const separate=await(await call('/admin/notifications',undefined,cookie)).json();assert.equal(separate.ticket,0);assert.equal(separate.car,2,'reading tickets never clears new vehicle badges');const cursor=inbox.cursor;await call('/admin/notifications/read',{cursor},cookie);assert.equal((await(await call('/admin/notifications',undefined,cookie)).json()).total,0);
 a=members.find((b:any)=>b.code===created.code);const patch={version:a.version,status:'CANCELLED',tripId:a.trip_id,driver:'',driverPhone:'',plate:'',operatorNote:''};res=await call('/admin/rides/'+a.id,patch,cookie);assert.equal(res.status,201,await res.clone().text());assert.equal((await pool.query('SELECT status FROM jinmemo_ride_pools')).rows[0].status,'OPEN');const guest={requestKey:randomUUID(),name:'Khách ngoài',phone:'0901234567',passengers:1,note:'Đón cùng tuyến'};res=await call('/admin/rides/pools/'+a.trip_id+'/guests',guest,cookie);assert.equal(res.status,201,await res.clone().text());assert.equal((await call('/admin/rides/pools/'+a.trip_id+'/guests',guest,cookie)).status,201);assert.equal((await pool.query('SELECT status FROM jinmemo_ride_pools')).rows[0].status,'LOCKED');
 const current=await(await call('/admin/transport-plan',undefined,cookie)).json();assert.equal((await call('/admin/transport-plan/sections/vehicles',{version:current.sectionVersions.vehicles,rows:[]},cookie)).status,400);assert.equal((await call('/admin/transport-plan',{version:current.version,plan:{...current.plan,areas:[]}},cookie)).status,400);
 for(const status of ['WAITING_PICKUP','PICKED_UP','RUNNING','COMPLETED']){const active=(await pool.query("SELECT * FROM jinmemo_ride_bookings WHERE trip_id=$1 AND status!='CANCELLED'",[a.trip_id])).rows[0];res=await call('/admin/rides/'+active.id,{...patch,version:active.version,status,driver:'Tài xế',driverPhone:'0901234567',plate:'43A-12345'},cookie);assert.equal(res.status,201,await res.clone().text());const all=(await pool.query("SELECT * FROM jinmemo_ride_bookings WHERE trip_id=$1 AND status!='CANCELLED'",[a.trip_id])).rows;assert.ok(all.every((b:any)=>b.status===status));}
 res=await call('/rides',{...input,requestKey:randomUUID(),time:'11:00'});assert.equal(res.status,201);await call('/admin/notifications/read',{cursor},cookie);inbox=await(await call('/admin/notifications',undefined,cookie)).json();assert.equal(inbox.car,1,'stale read cursor never swallows newer events');assert.equal((await pool.query('SELECT * FROM jinmemo_order_payments')).rowCount,0);

 const latest=await(await call('/admin/transport-plan',undefined,cookie)).json();
 res=await call('/admin/transport-plan/sections/fares',{version:latest.sectionVersions.fares,rows:latest.plan.fares.map((f:any)=>({...f,roundTripOnly:true}))},cookie);assert.equal(res.status,201,await res.clone().text());
 const privateQuery={...query,mode:'PRIVATE'},returnQuotes=(await(await call('/rides/quotes',privateQuery)).json()).data,returnQuote=returnQuotes.find((q:any)=>q.vehicleId==='v4');assert.equal(returnQuote.roundTrip,true);
 const returnInput={...input,...privateQuery,shareSize:undefined,requestKey:randomUUID(),expectedTotal:returnQuote.total,returnTime:'09:00'};
 assert.equal((await call('/rides',returnInput)).status,400,'return pickup cannot precede departure');
 res=await call('/rides',{...returnInput,returnTime:'18:00'});assert.equal(res.status,201,await res.clone().text());const returnCode=(await res.json()).code;
 const savedReturn=(await pool.query('SELECT data FROM jinmemo_ride_bookings WHERE code=$1',[returnCode])).rows[0].data;assert.equal(savedReturn.roundTrip,true);assert.equal(savedReturn.returnTime,'18:00');assert.equal(savedReturn.total,returnQuote.total);

 const posCall=(path:string,body:unknown,session='')=>fetch(base+'/pos/'+path,{
  method:'POST',headers:{'Content-Type':'application/json','X-JinMemo-POS':'1',Origin:process.env.PUBLIC_BASE_URL!,Cookie:session},body:JSON.stringify(body)
 });
 const counterInput={...returnInput,returnTime:'18:00',requestKey:randomUUID()};
 assert.equal((await posCall('rides',counterInput)).status,401);
 const posLogin=await posCall('login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});
 assert.equal(posLogin.status,201,await posLogin.clone().text());
 const posCookie=posLogin.headers.get('set-cookie')!.split(';')[0];
 const counterBooking=await posCall('rides',counterInput,posCookie);
 assert.equal(counterBooking.status,201,await counterBooking.clone().text());
 const {code:counterCode}=await counterBooking.json();
 assert.equal((await(await posCall('rides',counterInput,posCookie)).json()).code,counterCode);
 const counterRecord=(await pool.query('SELECT data FROM jinmemo_ride_bookings WHERE code=$1',[counterCode])).rows[0].data;
 assert.equal(counterRecord.channel,'POS');
 assert.ok(counterRecord.staffId);

 const counterId=randomUUID(),shiftId=randomUUID();
 assert.equal((await call('/admin/counters',{id:counterId,name:'Quầy xe test',status:'ACTIVE',version:0},cookie)).status,201);
 const cashInput={code:counterCode,counterId,expectedTotal:returnQuote.total};
 assert.equal((await posCall('rides/cash',cashInput)).status,401);
 assert.equal((await posCall('rides/cash',cashInput,posCookie)).status,409,'pending trip cannot be collected');
 const opened=await posCall('shifts',{requestId:shiftId,counterId,openingCash:100000},posCookie);
 assert.equal(opened.status,201,await opened.clone().text());
 const counterRow=(await pool.query('SELECT id,version FROM jinmemo_ride_bookings WHERE code=$1',[counterCode])).rows[0];
 const confirmed=await call('/admin/rides/'+counterRow.id,{...patch,version:counterRow.version,tripId:null,status:'WAITING_PICKUP',driver:'Tài xế test',driverPhone:'0901234567',plate:'43A12345'},cookie);
 assert.equal(confirmed.status,201,await confirmed.clone().text());
 const cash=await posCall('rides/cash',cashInput,posCookie);
 assert.equal(cash.status,201,await cash.clone().text());
 const receipt=await cash.json();
 assert.equal(receipt.amount,returnQuote.total);
 assert.equal((await(await posCall('rides/cash',cashInput,posCookie)).json()).id,receipt.id);
 assert.equal((await pool.query('SELECT id FROM jinmemo_pos_cash_movements WHERE shift_id=$1',[shiftId])).rowCount,1);
 const paid=(await(await posCall('rides/status',{code:counterCode},posCookie)).json());
 assert.equal(paid.paymentStatus,'PAID');
 assert.equal(paid.cashReceipt.id,receipt.id);

 const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 await pool.query('UPDATE jinmemo_ride_bookings SET visit_date=$1,data=$2 WHERE code=$3',[today,JSON.stringify({...savedReturn,returnTime:undefined}),returnCode]);
 await pool.query("UPDATE jinmemo_ride_bookings SET visit_date=$1,status='COMPLETED' WHERE code=$2",[today,counterCode]);
 const dispatch=await(await call('/admin/rides?dispatch=return',undefined,cookie)).json();
 assert.deepEqual(dispatch.data.map((row:any)=>row.code),[returnCode]);
 assert.equal(dispatch.dispatchCounts.all,2);
 assert.equal(dispatch.dispatchCounts.driver,1);
 assert.equal(dispatch.dispatchCounts.return,1);
 assert.equal((await call('/admin/rides?dispatch=invalid',undefined,cookie)).status,400);

 const costPath='/admin/rides/'+counterRow.id+'/agency-cost';
 const costVersion=(await pool.query('SELECT version FROM jinmemo_ride_bookings WHERE id=$1',[counterRow.id])).rows[0].version;
 assert.equal((await call(costPath,{version:costVersion,agencyCost:0},posCookie)).status,401);
 const costSave=await call(costPath,{version:costVersion,agencyCost:0},cookie);
 assert.equal(costSave.status,201,await costSave.clone().text());
 const savedCost=await costSave.json();assert.equal(savedCost.agencyCost,0);
 assert.equal((await call(costPath,{version:costVersion,agencyCost:null},cookie)).status,409);
 const costClear=await call(costPath,{version:savedCost.version,agencyCost:null},cookie);
 assert.equal(costClear.status,201,await costClear.clone().text());
 const costRecord=(await pool.query('SELECT data FROM jinmemo_ride_bookings WHERE id=$1',[counterRow.id])).rows[0].data;
 assert.equal(costRecord.agencyCost,null);assert.equal(costRecord.paymentStatus,'PAID');
 }finally{await app.close();}
});

test('same-day return fares are explicit, forced for return-only routes, and never enter shared pools',async()=>{
 const plan=planSchema.parse({enabled:true,vehicles:[{id:'v',name:'Car',seats:4}],areas:[{id:'a',name:'A'},{id:'b',name:'B'},{id:'ward',name:'Ward',parentId:'b',surcharges:{v:50000}}],fares:[{id:'f',from:'a',to:'b',vehicleId:'v',twoWay:true,sharedEnabled:true,privatePrice:300000,roundTripPrice:500000,seatPrice:0}],trips:[],requests:[]});
 const service=new RidesService({} as any),input={from:'a',to:'ward',date:'2099-06-01',time:'10:00',passengers:2,mode:'PRIVATE' as const,flexMinutes:0 as const};
 assert.equal((await service.offers(plan,input))[0].total,350000);
 const offer=(await service.offers(plan,{...input,roundTrip:true}))[0];assert.equal(offer.total,700000);assert.equal(offer.roundTrip,true);
 plan.fares[0].roundTripPrice=undefined;assert.equal((await service.offers(plan,{...input,roundTrip:true}))[0].total,700000);
 plan.fares[0].roundTripOnly=true;const forced=(await service.offers(plan,input))[0];assert.equal(forced.roundTrip,true);assert.equal(forced.total,400000);
 assert.deepEqual(await service.offers(plan,{...input,mode:'SHARED'}),[]);
 assert.doesNotThrow(()=>checkReturnTime(true,'10:00','17:30'));assert.doesNotThrow(()=>checkReturnTime(true,'10:00'));
 for(const time of ['09:00','10:00'])assert.throws(()=>checkReturnTime(true,'10:00',time),/Giờ về/);
 assert.throws(()=>checkReturnTime(false,'10:00','17:00'),/Giờ về/);
});

test('shared ride availability is opt-in per matched route, without inheriting parent areas, while respecting reverse direction',async()=>{
 const plan=planSchema.parse({enabled:true,vehicles:[{id:'v',name:'Car',seats:4}],areas:[{id:'a',name:'A'},{id:'b',name:'B'},{id:'w',name:'Ward',parentId:'b',surcharges:{v:0}}],fares:[{id:'f',from:'a',to:'b',twoWay:true,vehicleId:'v',privatePrice:300000,seatPrice:0}],trips:[],requests:[]});
 const service=new RidesService({pool:{query:async()=>({rows:[]})}} as any),input={from:'a',to:'w',date:'2099-06-01',time:'10:00',passengers:1,mode:'SHARED' as const,flexMinutes:0 as const};
 assert.deepEqual(await service.offers(plan,input),[]);
 assert.equal((await service.offers(plan,{...input,mode:'PRIVATE'})).length,1);
 plan.fares[0].sharedEnabled=true;assert.deepEqual(await service.offers(plan,input),[]);assert.deepEqual(await service.offers(plan,{...input,from:'w',to:'a'}),[]);assert.equal((await service.offers(plan,{...input,to:'b'})).length,1);assert.equal((await service.offers(plan,{...input,from:'b',to:'a'})).length,1);
 plan.fares[0].sharedEnabled=false;assert.deepEqual(await service.offers(plan,input),[]);
});

test('public catalog and booking creation fail closed for unpriced remote areas instead of charging the city fare',async()=>{process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.ADMIN_EMAIL='';process.env.ADMIN_PASSWORD='';const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();try{await app.init();const plan=planSchema.parse({enabled:true,vehicles:[{id:'car',name:'Car',seats:4}],areas:[{id:'ha',name:'Hội An'},{id:'dn',name:'Đà Nẵng'},{id:'lang-co',name:'Lăng Cô',parentId:'dn'},{id:'ban-co',name:'Đỉnh Bàn Cờ',parentId:'dn',central:false},{id:'airport',name:'Sân bay',parentId:'dn',central:true}],fares:[{id:'city',from:'ha',to:'dn',vehicleId:'car',privatePrice:250000,seatPrice:0,twoWay:true}],trips:[],requests:[]});await pool.query('INSERT INTO jinmemo_settings(id,data)VALUES($1,$2)',['transport-plan',JSON.stringify(plan)]);const service=module.get(RidesService),input={from:'ha',to:'lang-co',passengers:1,date:'2099-06-01',time:'10:00',flexMinutes:0,mode:'PRIVATE'},ids=(await service.catalog()).data.areas.map(a=>a.id);assert.deepEqual(ids,['ha','dn','airport']);assert.deepEqual((await service.quotes(input)).data,[]);assert.equal((await service.quotes({...input,to:'airport'})).data[0].total,250000);const booking={...input,requestKey:randomUUID(),vehicleId:'car',expectedTotal:250000,contact:{name:'Remote guest',phone:'0901234567',email:'remote@example.test'},pickup:'Hội An hotel',dropoff:'Lăng Cô resort',note:''};await assert.rejects(service.create(booking),/chưa có giá được duyệt/);await assert.rejects(service.create({...booking,to:'ban-co',requestKey:randomUUID()}),/chưa có giá được duyệt/);assert.equal((await pool.query('SELECT id FROM jinmemo_ride_bookings')).rowCount,0);}finally{await app.close();}});

 test('destinations follow departure, central approval, direction and passenger capacity',async()=>{
 const plan=planSchema.parse({enabled:true,vehicles:[{id:'car',name:'Car',seats:3},{id:'van',name:'Van',seats:6}],areas:[{id:'ha',name:'Hoi An'},{id:'dn',name:'Da Nang'},{id:'center',name:'Center',parentId:'dn',central:true},{id:'remote',name:'Remote',parentId:'dn'},{id:'hue',name:'Hue'}],fares:[{id:'f',from:'ha',to:'dn',vehicleId:'car',privatePrice:250000,seatPrice:0,twoWay:true},{id:'h',from:'hue',to:'dn',vehicleId:'van',privatePrice:900000,seatPrice:0}],trips:[],requests:[]});
 const service=new RidesService({} as any);service.plan=async()=>plan;
 assert.deepEqual((await service.destinations('ha','2')).data,['dn','center']);
 assert.deepEqual((await service.destinations('center','2')).data,['ha']);
 assert.deepEqual((await service.destinations('ha','4')).data,[]);
 assert.deepEqual((await service.destinations('ha','1','SHARED')).data,[]);plan.fares[0].sharedEnabled=true;plan.vehicles[0].sharedSizes=[2];assert.deepEqual((await service.destinations('ha','1','SHARED')).data,['dn','center']);assert.deepEqual((await service.destinations('ha','3','SHARED')).data,[]);
 assert.deepEqual((await service.destinations('dn','1')).data,['ha']);
 assert.deepEqual((await service.destinations('hue','4')).data,['dn','center']);
 assert.deepEqual((await service.destinations('unknown','1')).data,[]);
 plan.enabled=false;assert.deepEqual((await service.destinations('ha','1')).data,[]);
 });

test('public central paths survive hidden unpriced intermediate districts',async()=>{
 const plan=planSchema.parse({enabled:true,vehicles:[{id:'car',name:'Car',seats:3,sharedSizes:[2]}],areas:[{id:'ha',name:'Hoi An'},{id:'dn',name:'Da Nang'},{id:'district',name:'District',parentId:'dn'},{id:'center',name:'Center',parentId:'district',central:true},{id:'remote',name:'Remote',parentId:'district'}],fares:[{id:'f',from:'ha',to:'dn',vehicleId:'car',privatePrice:250000,seatPrice:0,twoWay:true,sharedEnabled:true}],trips:[],requests:[]});
 const service=new RidesService({} as any);service.plan=async()=>plan;
 const catalog=(await service.catalog()).data;
 assert.deepEqual(catalog.areas.map(a=>a.id),['ha','dn','center']);
 assert.deepEqual(catalog.areas.find(a=>a.id==='center')!.sharedAncestors,['center','district','dn']);
 assert.deepEqual(catalog.areas.find(a=>a.id==='ha')!.sharedAncestors,['ha']);
 assert.deepEqual((await service.destinations('ha','1','SHARED')).data,['dn','center']);
 assert.deepEqual((await service.destinations('center','1','SHARED')).data,['ha']);
 assert.deepEqual((await service.destinations('remote','1','SHARED')).data,[]);
});
